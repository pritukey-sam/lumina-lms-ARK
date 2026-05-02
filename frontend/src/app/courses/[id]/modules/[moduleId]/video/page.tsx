'use client';

import React, { useEffect, useState, use, useRef } from 'react';
import { api } from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  PlayCircle, CheckCircle2, Video, 
  ExternalLink, Loader2, Zap, ArrowRight, Lock, Clock,
  ChevronRight, Bookmark, ShieldCheck, Play, Trophy
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';

declare global {
  interface Window {
    onYouTubeIframeAPIReady: () => void;
    YT: any;
  }
}

export default function ModuleVideoPage({ params }: { params: Promise<{ id: string, moduleId: string }> }) {
  const { id, moduleId } = use(params);
  const router = useRouter();
  const [module, setModule] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedVideo, setSelectedVideo] = useState<any>(null);
  const [videoProgress, setVideoProgress] = useState<any[]>([]);
  const [quizUnlocked, setQuizUnlocked] = useState(false);
  const [apiReady, setApiReady] = useState(false);
  const [secureVideoUrl, setSecureVideoUrl] = useState<string | null>(null);
  const [videoLoadingError, setVideoLoadingError] = useState<string | null>(null);
  
  const saveInterval = useRef<NodeJS.Timeout | null>(null);
  const playerInstance = useRef<any>(null);
  const playerReady = useRef(false);

  useEffect(() => {
    fetchData(true);
    loadYoutubeAPI();
    window.onYouTubeIframeAPIReady = () => setApiReady(true);
    if (window.YT && window.YT.Player) setApiReady(true);

    return () => {
      if (saveInterval.current) clearInterval(saveInterval.current);
      if (playerInstance.current) try { playerInstance.current.destroy(); } catch (e) {}
    };
  }, [moduleId]);

  const fetchData = async (isInitial = false) => {
    const courseIdNum = parseInt(id);
    const moduleIdNum = parseInt(moduleId);
    
    if (isNaN(courseIdNum) || isNaN(moduleIdNum)) {
      if (isInitial) setLoading(false);
      return;
    }

    try {
      if (isInitial) setLoading(true);
      const [moduleData, progressData] = await Promise.all([
        api.common.getModule(moduleIdNum),
        api.employee.getModuleProgressDetail(courseIdNum, moduleIdNum)
      ]);
      setModule(moduleData);
      setVideoProgress(progressData.videos || []);
      setQuizUnlocked(progressData.quiz_unlocked);
      
      if (isInitial && moduleData.videos?.length > 0) {
         const firstIncomplete = moduleData.videos.find((v: any) => 
            !(progressData.videos || []).find((vp: any) => vp.video_id === v.id)?.is_completed
         );
         setSelectedVideo(firstIncomplete || moduleData.videos[0]);
      }
    } catch (error) { console.error(error); }
    finally { if (isInitial) setLoading(false); }
  };

  const handleVideoEnd = async (video: any) => {
    await api.employee.updateVideoProgress({ 
      video_id: video.id, 
      watched_seconds: video.duration_seconds || 10000 
    });
    const newProgress = await api.employee.getModuleProgressDetail(parseInt(id), parseInt(moduleId));
    setVideoProgress(newProgress.videos || []);
    setQuizUnlocked(newProgress.quiz_unlocked);

    const currentIndex = module.videos.findIndex((v: any) => v.id === video.id);
    if (currentIndex < module.videos.length - 1) {
       const nextVideo = module.videos[currentIndex + 1];
       toast.success(`Up Next: ${nextVideo.title}`, { position: 'bottom-center' });
       setSelectedVideo(nextVideo);
    } else {
       toast.success("All lectures completed!", { position: 'bottom-center' });
    }
  };

  const loadYoutubeAPI = () => {
    if (!window.YT) {
      const tag = document.createElement('script');
      tag.src = "https://www.youtube.com/iframe_api";
      const firstScriptTag = document.getElementsByTagName('script')[0];
      firstScriptTag.parentNode?.insertBefore(tag, firstScriptTag);
    } else if (window.YT && window.YT.Player) setApiReady(true);
  };

  const initPlayer = (video: any) => {
    if (!video) return;
    if (saveInterval.current) { clearInterval(saveInterval.current); saveInterval.current = null; }
    const videoId = getYouTubeId(video.video_url);

    if (!videoId) {
        setTimeout(() => {
            const vidElement = document.getElementById('html5-video-player') as HTMLVideoElement;
            if (vidElement) {
                const lastProgress = videoProgress.find(vp => vp.video_id === video.id);
                const lastWatched = lastProgress?.watched_seconds || 0;
                if (lastWatched > 0 && vidElement.currentTime === 0) vidElement.currentTime = lastWatched;

                saveInterval.current = setInterval(async () => {
                    if (vidElement && !vidElement.paused) {
                        try {
                            const isNearEnd = vidElement.currentTime > (vidElement.duration * 0.9);
                            await api.employee.updateVideoProgress({ 
                               video_id: video.id, 
                               watched_seconds: isNearEnd ? vidElement.duration : vidElement.currentTime 
                            });
                            const newProgress = await api.employee.getModuleProgressDetail(parseInt(id), parseInt(moduleId));
                            setVideoProgress(newProgress.videos || []);
                            setQuizUnlocked(newProgress.quiz_unlocked);
                        } catch (e) { console.error(e); }
                    }
                }, 10000);
            }
        }, 100);
        return;
    }

    if (!window.YT || !window.YT.Player) return;
    if (playerInstance.current) { try { playerInstance.current.destroy(); } catch (e) {} playerInstance.current = null; playerReady.current = false; }

    const container = document.getElementById('player-container');
    if (container) container.innerHTML = '<div id="youtube-player-element" class="w-full h-full"></div>';
    else return;

    const lastProgress = videoProgress.find(vp => vp.video_id === video.id);
    const lastWatched = lastProgress?.watched_seconds || 0;

    try {
      playerInstance.current = new window.YT.Player('youtube-player-element', {
        height: '100%', width: '100%', videoId: videoId,
        playerVars: { 'playsinline': 1, 'modestbranding': 1, 'rel': 0, 'autoplay': 1, 'enablejsapi': 1 },
        events: {
          'onReady': (e: any) => {
              if (lastWatched > 0) e.target.seekTo(lastWatched, true);
              saveInterval.current = setInterval(async () => {
                  if (playerInstance.current && playerInstance.current.getPlayerState() === 1) {
                      const current = playerInstance.current.getCurrentTime();
                      const duration = playerInstance.current.getDuration();
                      const isNearEnd = current > (duration * 0.9);

                      await api.employee.updateVideoProgress({ 
                         video_id: video.id, 
                         watched_seconds: isNearEnd ? duration : current 
                      });
                      const newP = await api.employee.getModuleProgressDetail(parseInt(id), parseInt(moduleId));
                      setVideoProgress(newP.videos || []);
                      setQuizUnlocked(newP.quiz_unlocked);
                  }
              }, 10000);
          },
          'onStateChange': (e: any) => {
              if (e.data === 0) handleVideoEnd(video);
          }
        }
      });
      playerReady.current = true;
    } catch (e) { console.error(e); }
  };

  useEffect(() => {
    if (selectedVideo && selectedVideo.video_url) {
      setSecureVideoUrl(null);
      setVideoLoadingError(null);
      if (getYouTubeId(selectedVideo.video_url) || getVimeoId(selectedVideo.video_url)) {
         setSecureVideoUrl(selectedVideo.video_url);
      } else if (selectedVideo.video_url.startsWith('http://') || selectedVideo.video_url.startsWith('https://')) {
         setSecureVideoUrl(selectedVideo.video_url);
      } else {
         api.employee.getVideoUrl(selectedVideo.id)
           .then(res => setSecureVideoUrl(res.video_url))
           .catch((err) => setVideoLoadingError(err.message || "Access denied."));
      }
    }
  }, [selectedVideo]);

  useEffect(() => {
    if (secureVideoUrl && apiReady) {
      const timer = setTimeout(() => initPlayer(selectedVideo), 100);
      return () => clearTimeout(timer);
    }
  }, [secureVideoUrl, apiReady, selectedVideo]);

  const getYouTubeId = (url: string) => {
    if (!url) return null;
    const match = url.match(/^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/);
    return (match && match[2].length === 11) ? match[2] : null;
  };

  const getVimeoId = (url: string) => {
    if (!url) return null;
    const match = url.match(/vimeo\.com\/(?:.*#|.*\/videos\/)?([0-9]+)/);
    return match ? match[1] : null;
  };

  const getVideoProgressPercent = (videoId: number) => {
    const vp = videoProgress.find(p => p.video_id === videoId);
    return !vp || vp.duration_seconds === 0 ? 0 : Math.min(100, Math.round((vp.watched_seconds / vp.duration_seconds) * 100));
  };

  if (loading) return (
    <div className="animate-pulse space-y-12">
      <div className="aspect-video bg-white rounded-[2.5rem] border border-[#EAEAEA]" />
      <div className="h-24 bg-white rounded-2xl border border-[#EAEAEA]" />
    </div>
  );

  const overallProgress = Math.round((videoProgress.filter(v => v.is_completed).length / (videoProgress.length || 1)) * 100);

  return (
    <div className="space-y-6">
        {/* Video Player */}
        <div className="bg-black aspect-video rounded-lg overflow-hidden relative border border-gray-200">
            {!selectedVideo || !selectedVideo.video_url ? (
                <div className="w-full h-full flex flex-col items-center justify-center text-gray-500 space-y-2">
                    <Video className="w-12 h-12 opacity-20" />
                    <span className="text-sm font-medium">Select a video</span>
                </div>
            ) : videoLoadingError ? (
                <div className="w-full h-full flex flex-col items-center justify-center text-red-400 space-y-2">
                    <Lock className="w-12 h-12 opacity-30" />
                    <span className="text-sm font-medium">{videoLoadingError}</span>
                </div>
            ) : !secureVideoUrl ? (
                <div className="w-full h-full flex flex-col items-center justify-center text-gray-400 space-y-4">
                    <Loader2 className="w-8 h-8 animate-spin" />
                    <span className="text-xs font-medium">Loading video...</span>
                </div>
            ) : getYouTubeId(secureVideoUrl) ? (
                <div id="player-container" className="w-full h-full">
                    <div id="youtube-player-element" className="w-full h-full" />
                </div>
            ) : getVimeoId(secureVideoUrl) ? (
                <iframe
                    src={`https://player.vimeo.com/video/${getVimeoId(secureVideoUrl)}?autoplay=1`}
                    className="w-full h-full object-contain border-0"
                    allow="autoplay; fullscreen; picture-in-picture"
                    allowFullScreen
                />
            ) : (
                <video 
                    key={secureVideoUrl}
                    id="html5-video-player"
                    className="w-full h-full object-contain" 
                    controls autoPlay playsInline width="100%" controlsList="nodownload"
                    onEnded={() => handleVideoEnd(selectedVideo)}
                    onError={(e) => {
                        console.error("Video Error:", e);
                        setVideoLoadingError("Failed to load video.");
                    }}
                >
                    <source src={secureVideoUrl} type="video/mp4" />
                </video>
            )}
        </div>

        {/* Video Info & Controls */}
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 pb-6 border-b border-gray-200">
            <div className="space-y-2">
               <h3 className="text-xl font-semibold text-gray-900">
                   {selectedVideo?.title}
               </h3>
               {selectedVideo?.description && (
                 <p className="text-sm text-gray-600 max-w-3xl">
                   {selectedVideo.description}
                 </p>
               )}
               <div className="flex flex-wrap gap-4 pt-2 text-xs text-gray-500">
                   <div className="flex items-center gap-1.5">
                       <Clock className="w-3.5 h-3.5" />
                       <span>
                          {selectedVideo?.duration_seconds ? `${Math.floor(selectedVideo.duration_seconds / 60)}m ${(selectedVideo.duration_seconds % 60)}s` : '00:00'}
                       </span>
                   </div>
                   {videoProgress.find(vp => vp.video_id === selectedVideo?.id)?.is_completed && (
                       <div className="flex items-center gap-1.5 text-emerald-600 font-medium">
                           <CheckCircle2 className="w-3.5 h-3.5" />
                           <span>Completed</span>
                       </div>
                   )}
               </div>
            </div>
            
            {/* Prev/Next Buttons */}
            <div className="flex items-center gap-3 shrink-0">
               <Button 
                 variant="outline" 
                 size="sm"
                 onClick={() => {
                   const currentIndex = module.videos.findIndex((v: any) => v.id === selectedVideo?.id);
                   if (currentIndex > 0) setSelectedVideo(module.videos[currentIndex - 1]);
                 }}
                 disabled={!module?.videos || module.videos.findIndex((v: any) => v.id === selectedVideo?.id) <= 0}
                 className="text-gray-600"
               >
                 Previous
               </Button>
               <Button 
                 size="sm"
                 onClick={() => {
                   const currentIndex = module.videos.findIndex((v: any) => v.id === selectedVideo?.id);
                   if (currentIndex < module.videos.length - 1) setSelectedVideo(module.videos[currentIndex + 1]);
                   else router.push(`/courses/${id}/modules/${moduleId}/quiz`);
                 }}
                 className="bg-gray-900 text-white hover:bg-gray-800"
               >
                 Next <ChevronRight className="w-4 h-4 ml-1" />
               </Button>
            </div>
        </div>

        {/* Lessons List for Current Module */}
        <div className="pt-2">
            <h4 className="text-base font-semibold text-gray-900 mb-4">Lessons in this module</h4>
            <div className="space-y-2">
                {module?.videos?.map((video: any, vIdx: number) => {
                    const isSelected = selectedVideo?.id === video.id;
                    const completed = videoProgress.find(vp => vp.video_id === video.id)?.is_completed;

                    return (
                        <div 
                            key={video.id}
                            onClick={() => setSelectedVideo(video)}
                            className={cn(
                                "p-3 rounded-md border transition-colors cursor-pointer flex items-center gap-3",
                                isSelected 
                                ? 'bg-gray-50 border-gray-300' 
                                : 'bg-white border-gray-100 hover:border-gray-200'
                            )}
                        >
                            <div className="flex items-center justify-center w-6 shrink-0">
                                {completed ? (
                                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                                ) : isSelected ? (
                                    <Play className="w-4 h-4 text-[#F26522] fill-[#F26522]" />
                                ) : (
                                    <PlayCircle className="w-4 h-4 text-gray-400" />
                                )}
                            </div>
                            <div className="flex-1 min-w-0">
                                <span className={cn(
                                    "text-sm block truncate", 
                                    isSelected ? 'font-semibold text-gray-900' : 'font-medium text-gray-700'
                                )}>
                                    {vIdx + 1}. {video.title}
                                </span>
                            </div>
                            <div className="text-xs text-gray-500 shrink-0">
                                {video.duration_seconds ? `${Math.floor(video.duration_seconds / 60)}m` : ''}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    </div>
  );
}
