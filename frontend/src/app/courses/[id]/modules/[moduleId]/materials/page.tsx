'use client';

import React, { useEffect, useState, use } from 'react';
import { api } from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  FileText, Download, CheckCircle2, 
  Sparkles, Loader2, ArrowRight, Zap,
  FileDown, BookOpen, ChevronRight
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

export default function ModuleMaterialsPage({ params }: { params: Promise<{ id: string, moduleId: string }> }) {
  const { id, moduleId } = use(params);
  const [module, setModule] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [completing, setCompleting] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);

  useEffect(() => {
    fetchData();
  }, [moduleId]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [moduleData, progressData] = await Promise.all([
        api.common.getModule(parseInt(moduleId)),
        api.employee.getModuleProgressDetail(parseInt(id), parseInt(moduleId))
      ]);
      setModule(moduleData);
      setIsCompleted(progressData.notes_completed);
    } catch (error) { console.error(error); }
    finally { setLoading(false); }
  };

  const markAsRead = async () => {
    try {
      setCompleting(true);
      await api.employee.updateDetailedProgress({
        course_id: parseInt(id),
        module_id: parseInt(moduleId),
        notes_viewed: true
      });
      setIsCompleted(true);
      toast.success('Notes marked as read!');
    } catch (error) { toast.error('Failed to update progress'); }
    finally { setCompleting(false); }
  };

  if (loading) return (
    <div className="animate-pulse grid grid-cols-1 md:grid-cols-2 gap-8 mt-12 bg-[#F9FAFB] -m-6 p-6 md:-m-12 md:p-12 min-h-screen">
      {[1, 2].map(i => <div key={i} className="h-64 bg-white rounded-[2.5rem] border border-[#EAEAEA]" />)}
    </div>
  );

  return (
    <div className="space-y-6 pb-12">
       <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
             <h2 className="text-xl font-semibold text-gray-900">Module Resources</h2>
             <p className="text-sm text-gray-500 mt-1">Access comprehensive guides, whitepapers, and technical specs.</p>
          </div>
          <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-md border border-gray-200">
             <BookOpen className="w-4 h-4 text-gray-400" />
             <span className="text-sm font-medium text-gray-700">{module?.notes?.length || 0} Assets</span>
          </div>
       </div>

       <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {module?.notes?.length > 0 ? (
             module.notes.map((note: any) => (
                <Card key={note.id} className="bg-white border border-gray-200 shadow-sm hover:shadow transition-shadow">
                   <CardContent className="p-5 space-y-4">
                      <div className="flex justify-between items-start">
                         <div className="w-10 h-10 bg-gray-50 rounded-md border border-gray-100 flex items-center justify-center text-gray-500">
                            <FileText className="w-5 h-5" />
                         </div>
                         <Badge variant="secondary" className="text-[10px] uppercase tracking-wider bg-gray-100 text-gray-600 hover:bg-gray-100">
                            {note.file_type}
                         </Badge>
                      </div>
                      
                      <div>
                         <h4 className="text-base font-semibold text-gray-900 line-clamp-1">{note.title || 'Technical Unit Notes'}</h4>
                         <p className="text-xs text-gray-500 mt-1 line-clamp-2">In-depth exploration of the core concepts discussed in this module session.</p>
                      </div>
                      
                      <div className="space-y-2 pt-2 border-t border-gray-100">
                         <a 
                            href={note.file_url} 
                            target="_blank" 
                            rel="noreferrer"
                            className="flex items-center justify-center gap-2 w-full h-9 bg-gray-900 hover:bg-gray-800 text-white rounded text-xs font-medium transition-colors"
                          >
                            <FileDown className="w-4 h-4" /> Download
                         </a>
                         <SummarizeNotesButton moduleId={parseInt(moduleId)} />
                      </div>
                   </CardContent>
                </Card>
             ))
          ) : (
             <div className="col-span-full flex flex-col items-center justify-center py-16 bg-gray-50 rounded-lg border border-dashed border-gray-200 text-gray-500">
                <FileText className="w-10 h-10 mb-3 opacity-20" />
                <p className="text-sm font-medium">No assets available for this module.</p>
             </div>
          )}
       </div>

       <div className="flex items-center justify-between pt-6 border-t border-gray-200">
          <Button 
            onClick={markAsRead}
            disabled={completing || isCompleted}
            variant={isCompleted ? "outline" : "default"}
            className={cn(
              "h-10 px-6 rounded-md font-medium text-sm gap-2",
              isCompleted && "text-emerald-600 border-emerald-200 bg-emerald-50"
            )}
          >
             {completing ? <Loader2 className="w-4 h-4 animate-spin" /> : isCompleted ? (
               <><CheckCircle2 className="w-4 h-4" /> Marked as Read</>
             ) : (
               <><CheckCircle2 className="w-4 h-4" /> Mark as Read</>
             )}
          </Button>
          
          <Link href={`/courses/${id}/modules/${moduleId}/assignment`}>
             <Button variant="outline" className="h-10 px-6 rounded-md font-medium text-sm gap-2">
                Next: Task <ArrowRight className="w-4 h-4" />
             </Button>
          </Link>
       </div>
    </div>
  );
}

function SummarizeNotesButton({ moduleId }: { moduleId: number }) {
  const [open, setOpen] = useState(false);
  const [summary, setSummary] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSummarize = async () => {
    setOpen(true);
    if (summary) return;
    setIsLoading(true);
    try {
      const data = await api.ai.summarize(moduleId);
      setSummary(data.summary);
    } catch (e: any) { toast.error("AI Summarization failed"); setSummary("Error retrieving summary."); }
    finally { setIsLoading(false); }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={
        <Button onClick={handleSummarize} variant="outline" className="w-full h-9 rounded text-xs font-medium text-[#F26522] border-[#F26522]/20 hover:bg-[#F26522]/5 gap-2">
          <Sparkles className="w-3.5 h-3.5" /> AI Summary
        </Button>
      } />
      <DialogContent className="bg-white border-gray-200 p-6 rounded-lg max-w-2xl">
         <DialogHeader>
           <div className="flex items-center gap-3 mb-4">
              <Sparkles className="w-5 h-5 text-[#F26522]" />
              <DialogTitle className="text-lg font-semibold text-gray-900">AI Summary</DialogTitle>
           </div>
         </DialogHeader>
         <div className="p-4 bg-gray-50 border border-gray-100 rounded-md min-h-[200px]">
           {isLoading ? (
             <div className="flex flex-col items-center justify-center h-full text-[#F26522] space-y-3 py-12">
                <Loader2 className="w-6 h-6 animate-spin" />
                <p className="text-xs font-medium text-gray-500">Generating Summary...</p>
             </div>
           ) : (
             <div className="prose prose-sm max-w-none text-gray-700">
                {summary.split('\n').map((line, i) => <p key={i} className="mb-2">{line}</p>)}
             </div>
           )}
         </div>
      </DialogContent>
    </Dialog>
  );
}
