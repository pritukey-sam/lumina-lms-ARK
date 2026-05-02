'use client';

import React, { useEffect, useState, use } from 'react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { 
  Upload, Download, CheckCircle2, 
  Bot, Loader2, ArrowRight, Bookmark,
  Clock, ShieldCheck, FileArchive, FileDown,
  Sparkles, GraduationCap
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import Link from 'next/link';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn } from '@/lib/utils';

export default function ModuleAssignmentPage({ params }: { params: Promise<{ id: string, moduleId: string }> }) {
  const { id, moduleId } = use(params);
  const [module, setModule] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => { fetchData(); }, [moduleId]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [moduleData, progressData] = await Promise.all([
        api.common.getModule(parseInt(moduleId)),
        api.employee.getModuleProgressDetail(parseInt(id), parseInt(moduleId))
      ]);
      setModule(moduleData);
      setSubmitted(progressData.assignment_submitted);
    } catch (error) { console.error(error); }
    finally { setLoading(false); }
  };

  if (loading) return (
    <div className="animate-pulse flex flex-col items-center justify-center min-h-screen bg-[#F9FAFB] -m-6 p-6 md:-m-12 md:p-12">
      <div className="w-full max-w-3xl h-[500px] bg-white rounded-[3rem] border border-[#EAEAEA]" />
    </div>
  );

  return (
    <div className="space-y-6 pb-12">
       <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
             <h2 className="text-xl font-semibold text-gray-900">Unit Deliverable</h2>
             <p className="text-sm text-gray-500 mt-1">Demonstrate your mastery through hands-on implementation.</p>
          </div>
          <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-md border border-gray-200">
             <GraduationCap className="w-4 h-4 text-gray-400" />
             <span className="text-sm font-medium text-gray-700">Project Based</span>
          </div>
       </div>

       <div className="max-w-4xl space-y-6">
          {module?.assignments?.length > 0 ? (
             module.assignments.map((assignment: any) => (
                <div key={assignment.id} className="bg-white border border-gray-200 rounded-lg p-6 space-y-6">
                   <div className="flex flex-col md:flex-row gap-6 items-start">
                      <div className="p-3 bg-gray-50 rounded-md border border-gray-100 shrink-0">
                         <Bookmark className="w-6 h-6 text-gray-500" />
                      </div>
                      <div className="space-y-3 flex-1">
                         <div className="flex flex-wrap gap-2">
                            <Badge variant="secondary" className="bg-gray-100 text-gray-600 font-normal text-xs px-2 py-0.5">Required Task</Badge>
                            {submitted && (
                               <Badge className="bg-emerald-50 text-emerald-600 border-emerald-200 font-medium text-xs px-2 py-0.5 flex items-center">
                                  <CheckCircle2 className="w-3 h-3 mr-1" /> Submitted
                               </Badge>
                            )}
                         </div>
                         <h3 className="text-lg font-semibold text-gray-900">{assignment.title}</h3>
                         <p className="text-sm text-gray-600 leading-relaxed">
                            {assignment.description || "Synthesize your learnings into a cohesive project structure. Follow the instructions and submit your finalized architecture as a ZIP archive."}
                         </p>
                      </div>
                   </div>

                   <div className="flex flex-col sm:flex-row gap-3 pt-2">
                      <a 
                         href={assignment.file_url} 
                         target="_blank" 
                         rel="noreferrer"
                         className="flex items-center justify-center gap-2 px-4 h-9 bg-gray-900 hover:bg-gray-800 text-white rounded text-sm font-medium transition-colors"
                       >
                         <FileDown className="w-4 h-4" /> Instructions.pdf
                      </a>
                      <div className="sm:w-auto w-full">
                         <AssignmentHelpButton assignmentId={assignment.id} />
                      </div>
                   </div>

                   <div className="pt-6 border-t border-gray-100">
                      <SubmissionHandler 
                        moduleId={parseInt(moduleId)} 
                        courseId={parseInt(id)} 
                        submitted={submitted}
                        onSuccess={() => setSubmitted(true)}
                      />
                   </div>
                </div>
             ))
          ) : (
             <div className="flex flex-col items-center justify-center py-16 bg-gray-50 rounded-lg border border-dashed border-gray-200 text-gray-500">
                <Bookmark className="w-10 h-10 mb-3 opacity-20" />
                <p className="text-sm font-medium">No deliverables required for this module.</p>
             </div>
          )}
       </div>

       <div className="flex items-center justify-between pt-6 border-t border-gray-200 max-w-4xl">
          <Link href={`/courses/${id}/modules/${moduleId}/quiz`} className="ml-auto">
             <Button className="h-10 px-6 rounded-md font-medium text-sm gap-2">
                Next: Assessment <ArrowRight className="w-4 h-4" />
             </Button>
          </Link>
       </div>
    </div>
  );
}

function SubmissionHandler({ moduleId, courseId, submitted, onSuccess }: any) {
  const [uploading, setUploading] = useState(false);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.endsWith('.zip')) {
      toast.error('Only ZIP archives are accepted for verification');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    try {
      setUploading(true);
      await api.employee.submitAssignment(moduleId, formData);
      await api.employee.updateDetailedProgress({
        course_id: courseId,
        module_id: moduleId,
        assignment_submitted: true
      });
      toast.success('Project submitted successfully!');
      onSuccess();
    } catch (error: any) {
      toast.error(error.message || 'Submission engine failure');
    } finally {
      setUploading(false);
    }
  };

  if (submitted) {
    return (
      <div className="flex items-center justify-between bg-emerald-50 text-emerald-700 px-6 py-4 rounded-md border border-emerald-200 text-sm">
         <div className="flex items-center gap-3">
            <FileArchive className="w-5 h-5 text-emerald-600" />
            <span className="font-medium">Assignment Submitted</span>
         </div>
         <CheckCircle2 className="w-5 h-5" />
      </div>
    );
  }

  return (
    <div className="w-full">
      <label className="flex flex-col items-center justify-center px-6 py-8 bg-gray-50 border-2 border-dashed border-gray-200 hover:border-[#F26522] text-gray-600 hover:text-[#F26522] hover:bg-orange-50/50 rounded-md cursor-pointer transition-colors">
        <div className="flex flex-col items-center gap-2">
           <Upload className="w-6 h-6 mb-1" />
           <span className="font-medium text-sm">{uploading ? 'Uploading...' : 'Upload ZIP file'}</span>
           <p className="text-xs text-gray-500">Max size: 50MB</p>
        </div>
        <input type="file" className="hidden" accept=".zip" onChange={handleFileUpload} disabled={uploading} />
      </label>
    </div>
  );
}

function AssignmentHelpButton({ assignmentId }: { assignmentId: number }) {
  const [open, setOpen] = useState(false);
  const [helpText, setHelpText] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleHelp = async () => {
    setOpen(true);
    if (helpText) return;
    setIsLoading(true);
    try {
      const data = await api.ai.assignmentHelp(assignmentId);
      setHelpText(data.help);
    } catch (e: any) { toast.error("AI Guidance engine offline"); setHelpText("Error retrieving AI assistance."); }
    finally { setIsLoading(false); }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={
        <Button onClick={handleHelp} variant="outline" className="w-full h-9 rounded text-xs font-medium text-gray-700 bg-white gap-2 flex-1">
          <Bot className="w-4 h-4 text-gray-500" /> Get Help
        </Button>
      } />
      <DialogContent className="bg-white border-gray-200 p-6 rounded-lg max-w-2xl">
         <DialogHeader>
           <div className="flex items-center gap-3 mb-4">
              <Bot className="w-5 h-5 text-gray-500" />
              <DialogTitle className="text-lg font-semibold text-gray-900">Task Guidance</DialogTitle>
           </div>
         </DialogHeader>
         <div className="p-4 bg-gray-50 border border-gray-100 rounded-md min-h-[200px]">
           {isLoading ? (
             <div className="flex flex-col items-center justify-center h-full text-gray-500 space-y-3 py-12">
                <Loader2 className="w-6 h-6 animate-spin" />
                <p className="text-xs font-medium">Analyzing task requirements...</p>
             </div>
           ) : (
             <div className="prose prose-sm max-w-none text-gray-700">
                {helpText.split('\n').map((line, i) => <p key={i} className="mb-2">{line}</p>)}
             </div>
           )}
         </div>
      </DialogContent>
    </Dialog>
  );
}
