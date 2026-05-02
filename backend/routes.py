from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Query
from pydantic import BaseModel
from typing import List, Optional
from database import get_db
from auth import hash_password, verify_password, generate_token, get_current_user, require_roles
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import func, case, text
from models import User, Course, Module, Video, Notes, Assignment, Quiz, Question, QuizAttempt, Submission, Enrollment, UserProgress, UserAnswer
from upload_utils import save_file_locally
import shutil
import os
import time
import io
from datetime import datetime, timezone
import pandas as pd
import json

router = APIRouter()

class ProfileUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    password: Optional[str] = None

class LoginRequest(BaseModel):
    email: str
    password: str

class CreateUserRequest(BaseModel):
    email: str
    password: str
    name: str
    role: str

class CreateCourseRequest(BaseModel):
    title: str
    description: Optional[str] = None
    thumbnail_url: Optional[str] = None

class CourseUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    thumbnail_url: Optional[str] = None
    curator_name: Optional[str] = None
    is_active: Optional[bool] = None

class AssignCourseRequest(BaseModel):
    course_id: int
    employee_id: int

class CreateModuleRequest(BaseModel):
    title: str
    description: Optional[str] = None
    order: int = 0

class AddVideoRequest(BaseModel):
    title: str
    video_url: str
    duration_seconds: int = 0

class QuestionCreate(BaseModel):
    type: str = "mcq"
    question_text: str
    options: Optional[str] = None
    correct_answer: str
    marks: int = 1
    explanation: Optional[str] = None

class CreateQuizRequest(BaseModel):
    title: str
    questions: List[QuestionCreate]

class QuizAnswer(BaseModel):
    question_id: int
    answer: str

class AttemptQuizRequest(BaseModel):
    answers: List[QuizAnswer]
    time_taken: int


# ── Auth ───────────────────────────────────────────────────────────────────────
@router.post("/login")
def login(body: LoginRequest, db: Session = Depends(get_db)):
    from models import Company
    user = db.query(User).filter(User.email == body.email).first()
    if not user or not verify_password(body.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    company = db.query(Company).filter(Company.id == user.company_id).first()
    if company:
        if company.status == "pending":
            raise HTTPException(status_code=403, detail="Your company account is pending approval.")
        if company.status == "rejected":
            raise HTTPException(status_code=403, detail="Your company registration request was rejected.")
            
    company_name = company.name if company else None
    plan_type = company.plan_type if company else "free"
    plan_price = company.plan_price if company else 0.0

    user.last_login_at = datetime.now(timezone.utc)
    db.commit()

    token = generate_token(user.id, user.email, user.role, user.company_id)
    return {
        "token": token, 
        "user": {
            "id": user.id, 
            "email": user.email, 
            "name": user.name, 
            "role": user.role,
            "company_id": user.company_id,
            "company_name": company_name,
            "employee_id": user.employee_id,
            "plan_type": plan_type,
            "plan_price": plan_price,
            "payment_status": company.payment_status if company else "completed"
        }
    }


from services.id_service import generate_user_id
from dependencies import get_current_company_id

# ── Admin ──────────────────────────────────────────────────────────────────────
@router.post("/create-user")
def create_user(body: CreateUserRequest, db: Session = Depends(get_db), current_user=Depends(require_roles(["admin"]))):
    try:
        company_id = current_user["company_id"]
        initials = "".join([n[0].upper() for n in body.name.split()[:2]])
        
        # Generate ID
        emp_id = generate_user_id(db, company_id, body.role)
        
        user = User(
            email=body.email,
            password_hash=hash_password(body.password),
            name=body.name,
            role=body.role,
            avatar_initials=initials,
            company_id=company_id,
            employee_id=emp_id
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        return user
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/create-course")
def create_course(body: CreateCourseRequest, db: Session = Depends(get_db), current_user=Depends(require_roles(["admin"]))):
    course = Course(
        title=body.title,
        description=body.description,
        thumbnail_url=body.thumbnail_url,
        created_by=current_user["id"],
        company_id=current_user["company_id"]
    )
    db.add(course)
    db.commit()
    db.refresh(course)
    return course

@router.put("/courses/{course_id}")
def update_course(course_id: int, body: CourseUpdate, db: Session = Depends(get_db), current_user=Depends(require_roles(["admin"]))):
    course = db.query(Course).filter(Course.id == course_id, Course.company_id == current_user["company_id"]).first()
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    
    if body.title: course.title = body.title
    if body.description: course.description = body.description
    if body.thumbnail_url: course.thumbnail_url = body.thumbnail_url
    if body.curator_name: course.curator_name = body.curator_name
    if body.is_active is not None: course.is_active = body.is_active
    
    db.commit()
    db.refresh(course)
    return course

@router.get("/users")
def get_users(db: Session = Depends(get_db), current_user=Depends(require_roles(["admin", "hr"]))):
    return db.query(User).filter(User.company_id == current_user["company_id"]).all()

@router.post("/assign-course")
def assign_course(body: AssignCourseRequest, db: Session = Depends(get_db), current_user=Depends(require_roles(["admin", "hr"]))):
    # Check if user exists
    user = db.query(User).filter(User.id == body.employee_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Check if course exists
    course = db.query(Course).filter(Course.id == body.course_id).first()
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
        
    # Check if already enrolled
    existing = db.query(Enrollment).filter(
        Enrollment.user_id == body.employee_id,
        Enrollment.course_id == body.course_id
    ).first()
    
    if existing:
        if not existing.is_active:
            existing.is_active = True
            db.commit()
        return {"message": "User already assigned to this course"}

    enrollment = Enrollment(user_id=body.employee_id, course_id=body.course_id)
    db.add(enrollment)
    db.commit()
    
    return {"message": f"Course '{course.title}' assigned to {user.name} successfully"}



@router.get("/search")
def global_search(q: str = Query(..., min_length=1), db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    search_term = f"%{q}%"
    company_id = current_user.get("company_id")
    
    # Search Courses
    courses = db.query(Course).filter(
        Course.company_id == company_id,
        Course.is_active == True,
        (Course.title.ilike(search_term)) | (Course.description.ilike(search_term))
    ).limit(5).all()
    
    # Search Users (Admin/HR only)
    users = []
    if current_user["role"] in ["admin", "hr"]:
        users = db.query(User).filter(
            User.company_id == company_id,
            (User.name.ilike(search_term)) | (User.email.ilike(search_term))
        ).limit(5).all()
        
    return {
        "courses": [{"id": c.id, "title": c.title, "type": "course"} for c in courses],
        "users": [{"id": u.id, "name": u.name, "role": u.role, "type": "user"} for u in users]
    }

# ── HR ─────────────────────────────────────────────────────────────────────────
@router.get("/employee-progress")
def get_employee_progress(db: Session = Depends(get_db), current_user=Depends(require_roles(["hr", "admin"]))):
    # Fetch all enrollments with user and course info for the company
    results = db.query(
        Enrollment, User, Course
    ).join(User, Enrollment.user_id == User.id
    ).join(Course, Enrollment.course_id == Course.id
    ).filter(User.company_id == current_user["company_id"]).all()
    
    return [{
        "employee_name": r.User.name,
        "employee_email": r.User.email,
        "course_title": r.Course.title,
        "status": "completed" if db.query(UserProgress).filter(UserProgress.user_id == r.User.id, UserProgress.course_id == r.Course.id, UserProgress.is_completed == True).first() else "in-progress",
        "assigned_at": r.Enrollment.enrolled_at.isoformat()
    } for r in results]


# ── Employee ───────────────────────────────────────────────────────────────────
@router.get("/my-courses")
def my_courses(db: Session = Depends(get_db), current_user=Depends(require_roles(["employee"]))):
    enrollments = db.query(Enrollment).options(joinedload(Enrollment.course)).filter(
        Enrollment.user_id == current_user["id"]
    ).all()
    
    results = []
    for e in enrollments:
        c = e.course
        total_modules = db.query(Module).filter(Module.course_id == c.id).count()
        completed_modules = db.query(UserProgress).filter(
            UserProgress.user_id == current_user["id"],
            UserProgress.course_id == c.id,
            UserProgress.is_completed == True
        ).count()
        
        status = "in_progress"
        if total_modules > 0 and completed_modules >= total_modules:
            status = "completed"
            
        results.append({
            "id": c.id,
            "title": c.title,
            "description": c.description,
            "thumbnail_url": c.thumbnail_url,
            "assigned_at": e.enrolled_at,
            "status": status,
            "completed_modules": completed_modules,
            "total_modules": total_modules
        })
    return results

@router.post("/complete-course/{course_id}")
def complete_course(course_id: int, db: Session = Depends(get_db), current_user=Depends(require_roles(["employee"]))):
    # Verify all modules completed
    total_modules = db.query(Module).filter(Module.course_id == course_id).count()
    completed_modules = db.query(UserProgress).filter(
        UserProgress.user_id == current_user["id"],
        UserProgress.course_id == course_id,
        UserProgress.is_completed == True
    ).count()
    
    if total_modules == 0:
        raise HTTPException(status_code=400, detail="This course has no modules to complete")
        
    if completed_modules < total_modules:
        raise HTTPException(status_code=400, detail=f"Please complete all modules first ({completed_modules}/{total_modules} done)")

    # Update Enrollment status (if status column exists) or UserProgress
    # For now, we rely on the dynamic status calculated in my-courses, 
    # but we can also store a formal "Certified" record or update Enrollment
    
    return {"message": "Course marked as completed!"}


# ── Stats ──────────────────────────────────────────────────────────────────────
@router.get("/stats")
def get_stats(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    role = current_user["role"]
    company_id = current_user.get("company_id")
    stats = {}
    
    if role == "admin":
        stats["totalUsers"] = db.query(User).filter(User.company_id == company_id).count()
        stats["totalCourses"] = db.query(Course).filter(Course.company_id == company_id).count()
        stats["totalAssignments"] = db.query(Enrollment).join(Course).filter(Course.company_id == company_id).count()
        stats["totalSubmissions"] = db.query(Submission).join(User).filter(User.company_id == company_id).count()
        stats["totalQuizAttempts"] = db.query(QuizAttempt).join(User).filter(User.company_id == company_id).count()
        
        # Count total unique user-course completions for the company
        completed_subq = db.query(UserProgress.user_id, UserProgress.course_id).filter(
            UserProgress.is_completed == True
        ).join(Course).filter(Course.company_id == company_id).distinct().subquery()
        stats["completedAssignments"] = db.query(func.count()).select_from(completed_subq).scalar() or 0
    elif role == "hr":
        stats["totalEmployees"] = db.query(User).filter(User.company_id == company_id, User.role == 'employee').count()
        stats["activeAssignments"] = db.query(Enrollment).join(Course).filter(Course.company_id == company_id).count()
        
        # Correctly count unique employee-course completions
        completed_subq = db.query(UserProgress.user_id, UserProgress.course_id).filter(
            UserProgress.is_completed == True
        ).join(Course).filter(Course.company_id == company_id).distinct().subquery()
        stats["completedAssignments"] = db.query(func.count()).select_from(completed_subq).scalar() or 0
        
        stats["totalSubmissions"] = db.query(Submission).join(User).filter(User.company_id == company_id).count()
    else:
        uid = current_user["id"]
        stats["myCourses"] = db.query(Enrollment).filter(Enrollment.user_id == uid).count()
        stats["completedCourses"] = db.query(UserProgress).filter(
            UserProgress.user_id == uid,
            UserProgress.is_completed == True
        ).distinct(UserProgress.course_id).count()
        stats["pendingCourses"] = stats["myCourses"] - stats["completedCourses"]
        stats["quizzesTaken"] = db.query(QuizAttempt).filter(QuizAttempt.user_id == uid).count()
        stats["submissionsMade"] = db.query(Submission).filter(Submission.user_id == uid).count()
        avg = db.query(func.avg(QuizAttempt.score)).filter(QuizAttempt.user_id == uid).scalar()
        stats["avgQuizScore"] = round(float(avg or 0), 1)
    return stats


@router.get("/dashboard/activity")
def get_activity_feed(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    role = current_user["role"]
    company_id = current_user.get("company_id")
    activities = []

    if role == "admin":
        users = db.query(User).filter(User.company_id == company_id).order_by(User.created_at.desc()).limit(5).all()
        for u in users:
            activities.append({"type": "user_registered", "message": f"{u.name} joined as {u.role}", "time": u.created_at, "icon": "user"})

        enrolls = db.query(Enrollment).join(User).filter(User.company_id == company_id).options(joinedload(Enrollment.user), joinedload(Enrollment.course)).order_by(Enrollment.enrolled_at.desc()).limit(5).all()
        for e in enrolls:
            activities.append({"type": "course_assigned", "message": f"{e.user.name} assigned to '{e.course.title}'", "time": e.enrolled_at, "icon": "book"})

        subs = db.query(Submission).join(User).filter(User.company_id == company_id).options(joinedload(Submission.user)).order_by(Submission.submitted_at.desc()).limit(5).all()
        for s in subs:
            activities.append({"type": "submission", "message": f"{s.user.name} submitted an assignment", "time": s.submitted_at, "icon": "upload"})

        quizzes = db.query(QuizAttempt).join(User).filter(User.company_id == company_id).options(joinedload(QuizAttempt.user)).order_by(QuizAttempt.attempted_at.desc()).limit(5).all()
        for q in quizzes:
            activities.append({"type": "quiz_attempt", "message": f"{q.user.name} scored {q.score}% on a quiz", "time": q.attempted_at, "icon": "trophy"})

    elif role == "hr":
        enrolls = db.query(Enrollment).join(User).filter(User.company_id == company_id).options(joinedload(Enrollment.user), joinedload(Enrollment.course)).order_by(Enrollment.enrolled_at.desc()).limit(12).all()
        for e in enrolls:
            activities.append({"type": "course_assigned", "message": f"{e.user.name} assigned to '{e.course.title}'", "time": e.enrolled_at, "icon": "book"})

    else:
        uid = current_user["id"]
        subs = db.query(Submission).options(joinedload(Submission.module)).filter(Submission.user_id == uid).order_by(Submission.submitted_at.desc()).limit(5).all()
        for s in subs:
            activities.append({"type": "submission", "message": f"You submitted '{s.module.title}'", "time": s.submitted_at, "icon": "upload"})

        quizzes = db.query(QuizAttempt).join(Quiz).filter(QuizAttempt.user_id == uid).order_by(QuizAttempt.attempted_at.desc()).limit(5).all()
        for q in quizzes:
             activities.append({"type": "quiz_attempt", "message": f"Scored {q.score}% on a quiz", "time": q.attempted_at, "icon": "trophy"})

    activities.sort(key=lambda x: x["time"] if x["time"] else datetime(1970, 1, 1, tzinfo=timezone.utc), reverse=True)
    return activities[:12]


# ── Modules ───────────────────────────────────────────────────────────────────

@router.post("/courses/{course_id}/modules")
def create_module(course_id: int, body: CreateModuleRequest, db: Session = Depends(get_db), current_user=Depends(require_roles(["admin"]))):
    new_module = Module(course_id=course_id, title=body.title, description=body.description, order=body.order)
    db.add(new_module)
    db.commit()
    db.refresh(new_module)
    return new_module

@router.get("/courses/{course_id}/modules")
def get_modules(course_id: int, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    try:
        from models import Course
        course = db.query(Course).filter(Course.id == course_id).first()
        if not course:
            raise HTTPException(status_code=404, detail="Course not found")
        modules = db.query(Module).filter(Module.course_id == course_id).options(
            joinedload(Module.videos), joinedload(Module.notes),
            joinedload(Module.assignments), joinedload(Module.quizzes)
        ).order_by(Module.order).all()
        results = []
        for m in modules:
            results.append({
                "id": m.id, "course_id": m.course_id, "title": m.title,
                "description": m.description, "order": m.order,
                "videos": [{"id": v.id, "title": v.title, "video_url": v.video_url} for v in m.videos],
                "notes": [{"id": n.id, "file_url": n.file_url, "file_type": n.file_type} for n in m.notes],
                "assignments": [{"id": a.id, "title": a.title, "file_url": a.file_url} for a in m.assignments],
                "quizzes": [{"id": q.id, "title": q.title} for q in m.quizzes]
            })
        return results
    except Exception as e:
        if isinstance(e, HTTPException): raise e
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/modules/{module_id}")
def get_module(module_id: int, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    module = db.query(Module).filter(Module.id == module_id).options(
        joinedload(Module.videos), joinedload(Module.notes),
        joinedload(Module.assignments), joinedload(Module.quizzes).joinedload(Quiz.questions)
    ).first()
    if not module:
        raise HTTPException(status_code=404, detail="Module not found")
    try:
        return {
            "id": module.id, "course_id": module.course_id, "title": module.title,
            "description": module.description, "order": module.order,
            "videos": [{"id": v.id, "title": v.title, "video_url": v.video_url, "duration_seconds": v.duration_seconds} for v in module.videos],
            "notes": [{"id": n.id, "file_url": n.file_url, "file_type": n.file_type} for n in module.notes],
            "assignments": [{"id": a.id, "title": a.title, "file_url": a.file_url} for a in module.assignments],
            "quizzes": [{"id": q.id, "title": q.title, "question_count": len(q.questions)} for q in module.quizzes]
        }
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@router.delete("/modules/{module_id}")
def delete_module(module_id: int, db: Session = Depends(get_db), current_user=Depends(require_roles(["admin"]))):
    module = db.query(Module).filter(Module.id == module_id).first()
    if not module:
        raise HTTPException(status_code=404, detail="Module not found")
    db.delete(module)
    db.commit()
    return {"message": "Module deleted successfully"}

@router.post("/modules/{module_id}/videos")
def add_video(module_id: int, body: AddVideoRequest, db: Session = Depends(get_db), current_user=Depends(require_roles(["admin"]))):
    new_video = Video(module_id=module_id, title=body.title, video_url=body.video_url, duration_seconds=body.duration_seconds)
    db.add(new_video)
    db.commit()
    db.refresh(new_video)
    return {
        "id": new_video.id,
        "module_id": new_video.module_id,
        "title": new_video.title,
        "video_url": new_video.video_url,
        "duration_seconds": new_video.duration_seconds,
        "created_at": new_video.created_at
    }

@router.post("/modules/{module_id}/notes")
async def add_notes(module_id: int, file: UploadFile = File(...), db: Session = Depends(get_db), current_user=Depends(require_roles(["admin"]))):
    # Local File Upload
    file_url = save_file_locally(file, folder="notes")
    if not file_url:
        raise HTTPException(status_code=500, detail="Failed to upload file to local storage")
        
    file_type = "pdf" if file.filename.endswith(".pdf") else "docx"
    new_notes = Notes(module_id=module_id, file_url=file_url, file_type=file_type)
    db.add(new_notes)
    db.commit()
    db.refresh(new_notes)
    return new_notes

@router.post("/modules/{module_id}/assignments")
async def add_assignment(module_id: int, title: str = Form(...), file: UploadFile = File(...), db: Session = Depends(get_db), current_user=Depends(require_roles(["admin"]))):
    # Local File Upload
    file_url = save_file_locally(file, folder="assignments")
    if not file_url:
        raise HTTPException(status_code=500, detail="Failed to upload assignment to local storage")
        
    new_assignment = Assignment(module_id=module_id, title=title, file_url=file_url)
    db.add(new_assignment)
    db.commit()
    db.refresh(new_assignment)
    return new_assignment

@router.delete("/videos/{video_id}")
def delete_video(video_id: int, db: Session = Depends(get_db), current_user=Depends(require_roles(["admin"]))):
    video = db.query(Video).filter(Video.id == video_id).first()
    if not video: raise HTTPException(status_code=404, detail="Video not found")
    db.delete(video)
    db.commit()
    return {"message": "Video deleted"}

@router.delete("/notes/{note_id}")
def delete_notes(note_id: int, db: Session = Depends(get_db), current_user=Depends(require_roles(["admin"]))):
    note = db.query(Notes).filter(Notes.id == note_id).first()
    if not note: raise HTTPException(status_code=404, detail="Notes not found")
    db.delete(note)
    db.commit()
    return {"message": "Notes deleted"}

@router.delete("/assignments/{assignment_id}")
def delete_assignment(assignment_id: int, db: Session = Depends(get_db), current_user=Depends(require_roles(["admin"]))):
    assignment = db.query(Assignment).filter(Assignment.id == assignment_id).first()
    if not assignment: raise HTTPException(status_code=404, detail="Assignment not found")
    db.delete(assignment)
    db.commit()
    return {"message": "Assignment deleted"}

# ── Quizzes ───────────────────────────────────────────────────────────────────

@router.post("/modules/{module_id}/quizzes")
def create_quiz(module_id: int, body: CreateQuizRequest, db: Session = Depends(get_db), current_user=Depends(require_roles(["admin"]))):
    if len(body.questions) == 0:
        raise HTTPException(status_code=400, detail="Quiz must have at least one question")
    new_quiz = Quiz(module_id=module_id, title=body.title)
    db.add(new_quiz)
    db.commit()
    db.refresh(new_quiz)
    for q in body.questions:
        question = Question(
            quiz_id=new_quiz.id, 
            type=q.type,
            question_text=q.question_text,
            options=q.options,
            correct_answer=q.correct_answer,
            marks=q.marks,
            explanation=q.explanation
        )
        db.add(question)
    db.commit()
    return {"id": new_quiz.id, "title": new_quiz.title, "questions_count": len(body.questions)}

@router.post("/modules/{module_id}/quizzes/bulk-preview")
async def bulk_preview_quiz(
    module_id: int, 
    file: UploadFile = File(...), 
    db: Session = Depends(get_db), 
    current_user=Depends(require_roles(["admin"]))
):
    try:
        contents = await file.read()
        df = pd.read_excel(io.BytesIO(contents))
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to read Excel file: {str(e)}")

    required_cols = ['question', 'type', 'correct_answer']
    for col in required_cols:
        if col not in df.columns:
            raise HTTPException(status_code=400, detail=f"Missing required column: {col}")

    # Fetch existing questions in this module to prevent duplicates
    existing_questions = db.query(Question.question_text).join(Quiz).filter(Quiz.module_id == module_id).all()
    existing_texts = {q[0].strip().lower() for q in existing_questions}
    seen_in_file = set()

    preview_data = []
    import json

    for index, row in df.iterrows():
        try:
            if pd.isna(row['question']): continue

            q_text = str(row['question']).strip()
            q_type = str(row['type']).strip().lower()
            error = None

            # Check for duplicates (existing in DB or already seen in this file)
            q_text_lower = q_text.lower()
            if q_text_lower in existing_texts:
                error = "Duplicate question skipped (already exists in this module)"
            elif q_text_lower in seen_in_file:
                error = "Duplicate question skipped (appears multiple times in this file)"
            
            seen_in_file.add(q_text_lower)
            
            if q_type not in ['mcq', 'fill', 'short'] and not error:
                error = f"Invalid type '{q_type}'"

            options = []
            if q_type == 'mcq':
                for i in range(1, 6): # Support up to 5 options
                    col_name = f'option{i}'
                    if col_name in row and not pd.isna(row[col_name]):
                        options.append(str(row[col_name]).strip())
                
                if len(options) < 2 and not error:
                    error = "MCQ must have at least 2 options"
                elif len(options) > 5 and not error:
                    error = "MCQ can have maximum 5 options"

            # Correct Answer Parsing & Validation
            correct = row['correct_answer']
            if pd.notna(correct):
                # Convert float/int to clean string (e.g., 1.0 -> "1")
                if isinstance(correct, (int, float)):
                    correct = str(int(correct))
                else:
                    correct = str(correct).strip()
            else:
                correct = ""

            if not correct and not error:
                error = "Correct answer is required"
            
            if q_type == 'mcq' and not error:
                if not correct.isdigit():
                    error = "MCQ correct_answer must be a number (1-5)"
                else:
                    idx = int(correct)
                    if idx < 1 or idx > len(options):
                        error = f"MCQ correct_answer must be between 1 and {len(options)}"

            marks = 1
            if 'marks' in row and not pd.isna(row['marks']):
                try: marks = int(row['marks'])
                except: pass

            # Explanation
            explanation = str(row['explanation']).strip() if 'explanation' in row and not pd.isna(row['explanation']) else None

            preview_data.append({
                "question_text": q_text,
                "type": q_type,
                "options_list": options,
                "correct_answer": correct,
                "marks": marks,
                "explanation": explanation,
                "error": error
            })

        except Exception as e:
            preview_data.append({
                "question_text": str(row.get('question', 'Unknown')),
                "error": str(e)
            })

    return {"questions": preview_data}

@router.post("/modules/{module_id}/quizzes/bulk-confirm")
async def bulk_confirm_quiz(
    module_id: int, 
    body: dict, # List of validated questions
    db: Session = Depends(get_db), 
    current_user=Depends(require_roles(["admin"]))
):
    questions_data = body.get("questions", [])
    if not questions_data:
        raise HTTPException(status_code=400, detail="No questions provided")

    quiz_title = f"Bulk Upload - {datetime.now().strftime('%Y-%m-%d %H:%M')}"
    new_quiz = Quiz(module_id=module_id, title=quiz_title)
    db.add(new_quiz)
    db.flush()

    import json
    for q in questions_data:
        if q.get("error"): continue # Skip rows with errors

        new_q = Question(
            quiz_id=new_quiz.id,
            type=q["type"],
            question_text=q["question_text"],
            options=json.dumps(q["options_list"]) if q["type"] == 'mcq' else None,
            correct_answer=q["correct_answer"],
            marks=q.get("marks", 1),
            explanation=q.get("explanation")
        )
        db.add(new_q)

    db.commit()
    return {"id": new_quiz.id, "title": new_quiz.title, "questions_count": len(questions_data)}

@router.get("/quizzes/sample-template")
async def download_quiz_template(current_user=Depends(require_roles(["admin"]))):
    # Create sample data
    data = [
        {
            "question": "What is the capital of France?",
            "type": "mcq",
            "option1": "London",
            "option2": "Paris",
            "option3": "Berlin",
            "option4": "Madrid",
            "option5": "",
            "correct_answer": "2",
            "marks": 5,
            "explanation": "Paris is the capital and largest city of France.",
            "difficulty": "Easy",
            "topic": "Geography"
        },
        {
            "question": "The chemical symbol for water is ___.",
            "type": "fill",
            "option1": "", "option2": "", "option3": "", "option4": "", "option5": "",
            "correct_answer": "H2O",
            "marks": 2,
            "explanation": "Water is H2O.",
            "difficulty": "Easy",
            "topic": "Science"
        },
        {
            "question": "Briefly explain the theory of relativity.",
            "type": "short",
            "option1": "", "option2": "", "option3": "", "option4": "", "option5": "",
            "correct_answer": "Einstein's theory...",
            "marks": 10,
            "explanation": "Relativity...",
            "difficulty": "Hard",
            "topic": "Physics"
        }
    ]
    
    df = pd.DataFrame(data)
    
    # Save to buffer
    output = io.BytesIO()
    with pd.ExcelWriter(output, engine='openpyxl') as writer:
        df.to_excel(writer, index=False, sheet_name='Quiz Template')
    
    output.seek(0)
    
    from fastapi.responses import StreamingResponse
    headers = {
        'Content-Disposition': 'attachment; filename="quiz_template.xlsx"'
    }
    return StreamingResponse(output, headers=headers, media_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')

@router.put("/quizzes/{quiz_id}")
def update_quiz(quiz_id: int, body: CreateQuizRequest, db: Session = Depends(get_db), current_user=Depends(require_roles(["admin"]))):
    quiz = db.query(Quiz).filter(Quiz.id == quiz_id).first()
    if not quiz:
        raise HTTPException(status_code=404, detail="Quiz not found")
    
    # Update title
    quiz.title = body.title
    
    # Remove existing student responses for these questions to avoid integrity errors
    db.query(UserAnswer).filter(UserAnswer.question_id.in_(db.query(Question.id).filter(Question.quiz_id == quiz_id))).delete(synchronize_session=False)
    
    # Remove existing questions
    db.query(Question).filter(Question.quiz_id == quiz_id).delete(synchronize_session=False)
    
    # Add new questions
    for q in body.questions:
        question = Question(
            quiz_id=quiz.id, 
            type=q.type,
            question_text=q.question_text,
            options=q.options,
            correct_answer=q.correct_answer,
            marks=q.marks,
            explanation=q.explanation
        )
        db.add(question)
        
    db.commit()
    return {"message": "Quiz updated successfully"}

@router.delete("/quizzes/{quiz_id}")
def delete_quiz(quiz_id: int, db: Session = Depends(get_db), current_user=Depends(require_roles(["admin"]))):
    quiz = db.query(Quiz).filter(Quiz.id == quiz_id).first()
    if not quiz: raise HTTPException(status_code=404, detail="Quiz not found")
    db.delete(quiz)
    db.commit()
    return {"message": "Quiz deleted"}

@router.get("/modules/{module_id}/quizzes")
def get_module_quizzes(module_id: int, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    return db.query(Quiz).filter(Quiz.module_id == module_id).all()

@router.get("/quizzes/{quiz_id}")
def get_quiz(quiz_id: int, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    quiz = db.query(Quiz).filter(Quiz.id == quiz_id).options(joinedload(Quiz.questions)).first()
    if not quiz:
        raise HTTPException(status_code=404, detail="Quiz not found")
    quiz_data = {"id": quiz.id, "title": quiz.title, "questions": [
        {
            "id": q.id, 
            "type": q.type,
            "question_text": q.question_text, 
            "options": q.options,
            "marks": q.marks
        } for q in quiz.questions
    ]}
    if current_user["role"] == "admin":
        for i, q in enumerate(quiz.questions):
            quiz_data["questions"][i]["correct_answer"] = q.correct_answer
            quiz_data["questions"][i]["explanation"] = q.explanation
    return quiz_data

@router.post("/quizzes/{quiz_id}/attempt")
def attempt_quiz(quiz_id: int, body: AttemptQuizRequest, db: Session = Depends(get_db), current_user=Depends(require_roles(["employee", "admin"]))):
    quiz = db.query(Quiz).filter(Quiz.id == quiz_id).options(joinedload(Quiz.questions)).first()
    if not quiz:
        raise HTTPException(status_code=404, detail="Quiz not found")
        
    total_marks = sum((q.marks if q.marks is not None else 1) for q in quiz.questions)
    earned_marks = 0.0
    question_map = {q.id: q for q in quiz.questions}
    
    user_answers_map = {}
    for ans in body.answers:
        if ans.question_id in question_map:
            q = question_map[ans.question_id]
            is_correct = False
            
            # Validation logic based on type
            if q.type == "mcq":
                is_correct = str(q.correct_answer).strip() == str(ans.answer).strip()
            elif q.type in ["fill", "short"]:
                is_correct = str(q.correct_answer).strip().lower() == str(ans.answer).strip().lower()
            elif q.type == "code":
                # Basic string match for now
                is_correct = str(q.correct_answer).strip() == str(ans.answer).strip()
            
            if is_correct:
                earned_marks += (q.marks if q.marks is not None else 1)
            
            user_answers_map[ans.question_id] = {
                "answer": ans.answer,
                "is_correct": is_correct,
                "correct_answer": q.correct_answer,
                "explanation": q.explanation,
                "marks_earned": (q.marks if q.marks is not None else 1) if is_correct else 0
            }
        else:
            raise HTTPException(status_code=400, detail=f"Question ID {ans.question_id} not in this quiz")
    
    percentage = round((earned_marks / total_marks) * 100, 2) if total_marks > 0 else 0
    status = "PASSED" if percentage >= 60 else "FAILED"
    
    # Get previous attempts to set attempt_number
    prev_attempts_count = db.query(QuizAttempt).filter(
        QuizAttempt.user_id == current_user["id"],
        QuizAttempt.quiz_id == quiz_id
    ).count()
    
    import json
    attempt = QuizAttempt(
        user_id=current_user["id"], 
        quiz_id=quiz_id, 
        score=float(earned_marks), 
        total_marks=total_marks,
        percentage=percentage,
        status=status,
        attempt_number=prev_attempts_count + 1,
        answers=json.dumps(user_answers_map),
        time_taken=body.time_taken
    )
    db.add(attempt)
    db.flush() # Get attempt ID

    # Store individual answers in the new UserAnswer table
    for q_id, data in user_answers_map.items():
        user_ans = UserAnswer(
            attempt_id=attempt.id,
            question_id=q_id,
            answer=str(data["answer"]),
            is_correct=data["is_correct"],
            marks_earned=data["marks_earned"]
        )
        db.add(user_ans)
    
    try:
        db.commit()
    except Exception as e:
        db.rollback()
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Failed to save quiz attempt: {str(e)}")

    # Sync with Module Progress if PASSED
    if status == "PASSED":
        try:
            module_id = quiz.module_id
            progress = db.query(UserProgress).filter(
                UserProgress.user_id == current_user["id"],
                UserProgress.module_id == module_id
            ).first()
            
            if progress:
                progress.quiz_completed = True
                if progress.video_watched and progress.notes_viewed:
                    progress.is_completed = True
                    if not progress.completed_at:
                        progress.completed_at = datetime.now(timezone.utc)
            else:
                # Fallback to get course_id if relationship not loaded
                course_id = 0
                mod = db.query(Module).filter(Module.id == module_id).first()
                if mod:
                    course_id = mod.course_id

                new_progress = UserProgress(
                    user_id=current_user["id"],
                    module_id=module_id,
                    course_id=course_id,
                    quiz_completed=True
                )
                db.add(new_progress)
            
            db.commit()
        except Exception as e:
            print(f"Warning: Progress sync failed: {e}")
            db.rollback()
    db.refresh(attempt)
    
    return {
        "id": attempt.id,
        "score": attempt.score, 
        "total_marks": attempt.total_marks, 
        "percentage": attempt.percentage,
        "status": attempt.status,
        "attempt_number": attempt.attempt_number,
        "attempted_at": attempt.attempted_at,
        "results": user_answers_map
    }

# ── Submissions ───────────────────────────────────────────────────────────────

@router.post("/modules/{module_id}/submit")
async def submit_assignment(module_id: int, file: UploadFile = File(...), db: Session = Depends(get_db), current_user=Depends(require_roles(["employee", "admin"]))):
    if not file.filename.endswith(".zip"):
        raise HTTPException(status_code=400, detail="Only ZIP files are allowed")
    
    # Local File Upload
    file_url = save_file_locally(file, folder="submissions")
    if not file_url:
        raise HTTPException(status_code=500, detail="Failed to upload submission to local storage")
        
    new_submission = Submission(user_id=current_user["id"], module_id=module_id, file_url=file_url)
    db.add(new_submission)
    db.commit()
    db.refresh(new_submission)
    return {"message": "Assignment submitted successfully", "submission_id": new_submission.id, "file_url": file_url}

@router.get("/submissions")
def get_all_submissions(current_user=Depends(require_roles(["admin", "hr"])), db: Session = Depends(get_db)):
    submissions = db.query(Submission).options(joinedload(Submission.user), joinedload(Submission.module)).all()
    return [{"id": s.id, "user_name": s.user.name, "user_email": s.user.email,
             "module_title": s.module.title, "file_url": s.file_url, "submitted_at": s.submitted_at} for s in submissions]

@router.get("/my-submissions")
def get_my_submissions(current_user=Depends(require_roles(["employee", "admin"])), db: Session = Depends(get_db)):
    submissions = db.query(Submission).filter(Submission.user_id == current_user["id"]).options(joinedload(Submission.module)).all()
    return [{"id": s.id, "module_title": s.module.title, "file_url": s.file_url, "submitted_at": s.submitted_at} for s in submissions]
@router.delete("/submissions/{submission_id}")
def delete_submission(submission_id: int, db: Session = Depends(get_db), current_user=Depends(require_roles(["admin", "hr"]))):
    submission = db.query(Submission).filter(Submission.id == submission_id).first()
    if not submission: raise HTTPException(status_code=404, detail="Submission not found")
    db.delete(submission)
    db.commit()
    return {"message": "Submission deleted"}
