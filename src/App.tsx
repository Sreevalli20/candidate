import { useState, useEffect, useRef, FormEvent } from "react";
import { 
  Users, 
  Search, 
  SlidersHorizontal, 
  Briefcase, 
  Award, 
  MapPin, 
  Building, 
  Sparkles, 
  CheckCircle, 
  FileSpreadsheet, 
  Terminal as TerminalIcon, 
  Sliders, 
  RefreshCw, 
  Plus, 
  UserPlus, 
  X, 
  ChevronRight, 
  Check, 
  AlertTriangle, 
  ShieldAlert, 
  ShieldCheck, 
  Clock, 
  Cpu, 
  FileText, 
  Settings, 
  Trash2, 
  Info, 
  TrendingUp, 
  BookOpen,
  ChevronDown,
  ChevronUp,
  Play,
  FileCheck,
  Eye,
  Activity,
  FileCode
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Candidate, MatchResult, JobDescription, SystemLog, PipelineProgress } from "./types";

export default function App() {
  // Application states
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [jobDescription, setJobDescription] = useState<JobDescription | null>(null);
  const [pipelineProgress, setPipelineProgress] = useState<PipelineProgress>({
    status: "idle",
    currentCandidateIndex: 0,
    totalCandidates: 0,
    currentStep: "System online. Ready to execute matching.",
    progressPercent: 0,
    logs: []
  });
  const [systemLogs, setSystemLogs] = useState<SystemLog[]>([]);
  const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(null);
  
  // UI states
  const [activeTab, setActiveTab] = useState<"candidates" | "add-candidate" | "settings">("candidates");
  const [searchTerm, setSearchTerm] = useState("");
  const [filterRec, setFilterRec] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"score" | "experience" | "signals">("score");
  const [showConsole, setShowConsole] = useState(false);
  const [isEditingJD, setIsEditingJD] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Advanced Dashboard & Telemetry State
  const [isDashboardExpanded, setIsDashboardExpanded] = useState(true);
  const [logFilter, setLogFilter] = useState<"ALL" | "INFO" | "WARN" | "ERROR" | "DEBUG">("ALL");
  const [logSearch, setLogSearch] = useState("");
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);

  // JD Form fields
  const [jdTitle, setJdTitle] = useState("");
  const [jdCompany, setJdCompany] = useState("");
  const [jdLocation, setJdLocation] = useState("");
  const [jdSummary, setJdSummary] = useState("");
  const [jdRequiredSkills, setJdRequiredSkills] = useState("");
  const [jdPreferredSkills, setJdPreferredSkills] = useState("");
  const [jdMinExp, setJdMinExp] = useState(5);
  const [jdEducation, setJdEducation] = useState("");

  // Candidate Form fields
  const [candName, setCandName] = useState("");
  const [candEmail, setCandEmail] = useState("");
  const [candPhone, setCandPhone] = useState("");
  const [candLocation, setCandLocation] = useState("San Francisco, CA");
  const [candEducation, setCandEducation] = useState("");
  const [candExpYears, setCandExpYears] = useState(5);
  const [candSkills, setCandSkills] = useState("");
  const [candSummary, setCandSummary] = useState("");
  const [candAssessment, setCandAssessment] = useState(85);
  const [candCognitive, setCandCognitive] = useState(85);
  const [candBehavioral, setCandBehavioral] = useState(85);
  const [candTechVerify, setCandTechVerify] = useState(true);

  // Console log element reference for auto-scroll
  const consoleBottomRef = useRef<HTMLDivElement>(null);

  // Fetch Candidates and Logs on load
  const fetchData = async () => {
    setIsRefreshing(true);
    try {
      const candRes = await fetch("/api/candidates");
      if (candRes.ok) {
        const data = await candRes.json();
        // Sort candidates by match result score initially if exists
        const sorted = (data.candidates as Candidate[]).sort((a, b) => {
          const scoreA = a.matchResult?.overallMatchScore || 0;
          const scoreB = b.matchResult?.overallMatchScore || 0;
          return scoreB - scoreA;
        });
        setCandidates(sorted);
        setJobDescription(data.jobDescription);
        
        // Initialize JD forms with current active JD
        if (data.jobDescription) {
          setJdTitle(data.jobDescription.title);
          setJdCompany(data.jobDescription.company);
          setJdLocation(data.jobDescription.location);
          setJdSummary(data.jobDescription.summary);
          setJdRequiredSkills(data.jobDescription.requiredSkills.join(", "));
          setJdPreferredSkills(data.jobDescription.preferredSkills.join(", "));
          setJdMinExp(data.jobDescription.minExperienceYears);
          setJdEducation(data.jobDescription.educationRequired);
        }
      }

      const logsRes = await fetch("/api/candidates/logs");
      if (logsRes.ok) {
        const logsData = await logsRes.json();
        setSystemLogs(logsData);
      }
    } catch (err: any) {
      if (err instanceof TypeError || (err && err.message && err.message.includes("Failed to fetch"))) {
        console.warn("Express API server is initializing or temporarily unreachable. Retrying shortly...");
      } else {
        console.error("Error loading data from Express api server:", err);
      }
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Poll for pipeline progress and system logs
  useEffect(() => {
    let intervalId: any;
    
    const checkPipeline = async () => {
      try {
        const res = await fetch("/api/pipeline/status");
        if (res.ok) {
          const progress: PipelineProgress = await res.json();
          setPipelineProgress(progress);
          
          if (progress.status === "processing") {
            // Keep polling frequently
            const logsRes = await fetch("/api/candidates/logs");
            if (logsRes.ok) {
              const logsData = await logsRes.json();
              setSystemLogs(logsData);
            }
          } else if (progress.status === "completed" || progress.status === "failed") {
            // Refresh main table when pipeline state changes to finished
            fetchData();
          }
        }
      } catch (e: any) {
        if (e instanceof TypeError || (e && e.message && e.message.includes("Failed to fetch"))) {
          console.warn("Pipeline status server is booting or temporarily offline. Retrying...");
        } else {
          console.error("Error polling pipeline progress:", e);
        }
      }
    };

    // Run immediately and then start polling interval
    checkPipeline();
    intervalId = setInterval(checkPipeline, 1500);

    return () => clearInterval(intervalId);
  }, [pipelineProgress.status]);

  // Auto-scroll console terminal to bottom
  useEffect(() => {
    if (consoleBottomRef.current) {
      consoleBottomRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [systemLogs, pipelineProgress.logs]);

  // Trigger matching pipeline
  const handleTriggerPipeline = async () => {
    try {
      const res = await fetch("/api/candidates/process", {
        method: "POST",
        headers: { "Content-Type": "application/json" }
      });
      if (res.ok) {
        setPipelineProgress(prev => ({
          ...prev,
          status: "processing",
          progressPercent: 5,
          currentStep: "Invoking backend API matching process..."
        }));
        setSelectedCandidate(null);
      }
    } catch (e) {
      console.error("Error triggering matching pipeline:", e);
    }
  };

  // Save Job Description
  const handleSaveJD = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/job-description", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: jdTitle,
          company: jdCompany,
          location: jdLocation,
          summary: jdSummary,
          requiredSkills: jdRequiredSkills.split(",").map(s => s.trim()).filter(Boolean),
          preferredSkills: jdPreferredSkills.split(",").map(s => s.trim()).filter(Boolean),
          minExperienceYears: Number(jdMinExp),
          educationRequired: jdEducation
        })
      });
      if (res.ok) {
        const data = await res.json();
        setJobDescription(data.jobDescription);
        setIsEditingJD(false);
        fetchData();
      }
    } catch (err) {
      console.error("Error saving job description:", err);
    }
  };

  // Add Custom Candidate
  const handleAddCandidate = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/candidates/add", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: candName,
          email: candEmail,
          phone: candPhone,
          location: candLocation,
          education: candEducation,
          experienceYears: Number(candExpYears),
          skills: candSkills,
          experienceSummary: candSummary,
          assessmentScore: Number(candAssessment),
          cognitiveAbility: Number(candCognitive),
          behavioralFit: Number(candBehavioral),
          technicalVerify: candTechVerify
        })
      });
      if (res.ok) {
        // Reset form
        setCandName("");
        setCandEmail("");
        setCandPhone("");
        setCandEducation("");
        setCandSkills("");
        setCandSummary("");
        setCandAssessment(85);
        setCandCognitive(85);
        setCandBehavioral(85);
        setCandTechVerify(true);
        
        setActiveTab("candidates");
        fetchData();
      }
    } catch (err) {
      console.error("Error registering candidate:", err);
    }
  };

  // Clear backend logs
  const handleClearLogs = async () => {
    try {
      const res = await fetch("/api/candidates/logs/clear", { method: "POST" });
      if (res.ok) {
        setSystemLogs([]);
      }
    } catch (e) {
      console.error("Error clearing logs:", e);
    }
  };

  // Filter and Sort Candidates
  const filteredCandidates = candidates.filter(cand => {
    const textMatch = 
      cand.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      cand.skills.some(s => s.toLowerCase().includes(searchTerm.toLowerCase())) ||
      cand.experienceSummary.toLowerCase().includes(searchTerm.toLowerCase());
    
    if (filterRec === "all") return textMatch;
    return textMatch && cand.matchResult?.recommendation === filterRec;
  }).sort((a, b) => {
    if (sortBy === "score") {
      const scoreA = a.matchResult?.overallMatchScore || 0;
      const scoreB = b.matchResult?.overallMatchScore || 0;
      return scoreB - scoreA;
    } else if (sortBy === "experience") {
      return b.experienceYears - a.experienceYears;
    } else { // signals average
      const sigA = (a.redrobSignals.assessmentScore + a.redrobSignals.cognitiveAbility + a.redrobSignals.behavioralFit) / 3;
      const sigB = (b.redrobSignals.assessmentScore + b.redrobSignals.cognitiveAbility + b.redrobSignals.behavioralFit) / 3;
      return sigB - sigA;
    }
  });

  const getRecommendationBadgeColor = (rec: string) => {
    switch (rec) {
      case "Highly Recommended":
        return "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
      case "Recommended":
        return "bg-blue-500/10 text-blue-400 border-blue-500/20";
      case "Consider":
        return "bg-amber-500/10 text-amber-400 border-amber-500/20";
      default:
        return "bg-slate-500/10 text-slate-400 border-slate-500/20";
    }
  };

  // Highlight matches in skills list
  const isSkillMatched = (skill: string) => {
    if (!jobDescription) return false;
    const req = jobDescription.requiredSkills.map(s => s.toLowerCase());
    const pref = jobDescription.preferredSkills.map(s => s.toLowerCase());
    return req.includes(skill.toLowerCase()) || pref.includes(skill.toLowerCase());
  };

  return (
    <div id="root-viewport" className="min-h-screen bg-[#0f172a] text-slate-300 font-sans flex flex-col antialiased selection:bg-emerald-500/30 selection:text-white">
      
      {/* Top Professional Header Navigation */}
      <header id="header-bar" className="sticky top-0 z-40 w-full border-b border-slate-800 bg-[#1e293b]/95 backdrop-blur-md px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-emerald-500 flex items-center justify-center text-slate-950 font-bold shadow-lg shadow-emerald-500/10">
            <Cpu className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold tracking-tight text-white leading-none">REDROB AI <span className="text-emerald-400">DISCOVERY</span></h1>
            <p className="text-[10px] text-slate-400 uppercase tracking-widest mt-1">Production-Grade ML Pipeline v4.2.0</p>
          </div>
        </div>

        {/* Global Toolbar and Tabs */}
        <div className="flex items-center gap-4">
          <nav className="flex bg-slate-950 p-1 rounded-lg border border-slate-800/80">
            <button
              id="tab-btn-candidates"
              onClick={() => setActiveTab("candidates")}
              className={`px-3 py-1.5 text-xs font-semibold rounded transition-all ${
                activeTab === "candidates" 
                  ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-bold shadow-sm" 
                  : "text-slate-400 hover:text-slate-200 border border-transparent"
              }`}
            >
              <div className="flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5" />
                <span>Candidates</span>
              </div>
            </button>
            <button
              id="tab-btn-add"
              onClick={() => setActiveTab("add-candidate")}
              className={`px-3 py-1.5 text-xs font-semibold rounded transition-all ${
                activeTab === "add-candidate" 
                  ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-bold shadow-sm" 
                  : "text-slate-400 hover:text-slate-200 border border-transparent"
              }`}
            >
              <div className="flex items-center gap-1.5">
                <UserPlus className="h-3.5 w-3.5" />
                <span>Register Candidate</span>
              </div>
            </button>
            <button
              id="tab-btn-settings"
              onClick={() => setActiveTab("settings")}
              className={`px-3 py-1.5 text-xs font-semibold rounded transition-all ${
                activeTab === "settings" 
                  ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-bold shadow-sm" 
                  : "text-slate-400 hover:text-slate-200 border border-transparent"
              }`}
            >
              <div className="flex items-center gap-1.5">
                <Settings className="h-3.5 w-3.5" />
                <span>Model Configurations</span>
              </div>
            </button>
          </nav>

          <div className="h-6 w-[1px] bg-slate-800"></div>

          {/* Diagnostic Console Trigger */}
          <button
            id="console-trigger-btn"
            onClick={() => setShowConsole(!showConsole)}
            className={`p-2.5 rounded border transition-all relative ${
              showConsole 
                ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30" 
                : "bg-slate-900 text-slate-400 border-slate-800 hover:bg-slate-850 hover:text-slate-200"
            }`}
            title="Toggle Live System Logs"
          >
            <TerminalIcon className="h-4 w-4" />
            <span className="absolute -top-1.5 -right-1.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-emerald-500 text-[8px] font-black text-slate-950">
              {systemLogs.length}
            </span>
          </button>

          {/* Quick Refresh */}
          <button
            id="refresh-btn"
            onClick={fetchData}
            disabled={isRefreshing}
            className="p-2.5 bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-slate-200 rounded transition-all"
            title="Force refresh backend data store"
          >
            <RefreshCw className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`} />
          </button>
        </div>
      </header>

      {/* Main Body */}
      <main id="main-content" className="flex-1 max-w-[1700px] w-full mx-auto p-6 flex flex-col gap-6">

        {/* Real-time Pipeline Dashboard & Verification Board (Phase 10 & Real-Time constraints) */}
        <div id="ai-pipeline-dashboard" className="bg-[#111827] border border-slate-800 rounded-lg shadow-xl overflow-hidden transition-all duration-300">
          
          {/* Dashboard Header */}
          <div className="bg-[#1e293b] px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`h-6 w-6 rounded-full flex items-center justify-center ${
                pipelineProgress.status === "processing" ? "bg-cyan-500/10 text-cyan-400 animate-pulse" : "bg-slate-800 text-slate-400"
              }`}>
                <Activity className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-xs font-black uppercase tracking-widest text-slate-200 font-mono">AI MATCH PIPELINE MONITOR & VERIFICATION STREAM</h2>
                <p className="text-[10px] text-slate-400 font-mono">Real-time compilation tracking & output artifact safety checking</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              {/* Status Badge */}
              {pipelineProgress.status === "processing" && (
                <span className="flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-mono font-bold bg-cyan-950/60 text-cyan-400 border border-cyan-800/60 rounded-full">
                  <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 animate-ping"></span>
                  PROCESSING ({pipelineProgress.progressPercent}% - Stage: {pipelineProgress.stage})
                </span>
              )}
              {pipelineProgress.status === "completed" && (
                <span className="flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-mono font-bold bg-emerald-950/60 text-emerald-400 border border-emerald-800/60 rounded-full">
                  <Check className="h-3 w-3" />
                  COMPLETED
                </span>
              )}
              {pipelineProgress.status === "failed" && (
                <span className="flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-mono font-bold bg-rose-950/60 text-rose-400 border border-rose-800/60 rounded-full">
                  <AlertTriangle className="h-3 w-3" />
                  FAILED
                </span>
              )}
              {pipelineProgress.status === "idle" && (
                <span className="flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-mono font-bold bg-slate-900 text-slate-500 border border-slate-800 rounded-full">
                  <Clock className="h-3 w-3" />
                  IDLE / STANDBY
                </span>
              )}

              {/* Collapse Toggle */}
              <button
                onClick={() => setIsDashboardExpanded(!isDashboardExpanded)}
                className="text-slate-400 hover:text-white transition-colors p-1 rounded hover:bg-slate-800"
                title={isDashboardExpanded ? "Collapse Dashboard" : "Expand Dashboard"}
              >
                {isDashboardExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Expanded Body Content */}
          <AnimatePresence initial={false}>
            {isDashboardExpanded && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="overflow-hidden"
              >
                <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch border-slate-800">
                  
                  {/* Left Column: Flow Progress & Stepper (8 Cols) */}
                  <div className="lg:col-span-8 flex flex-col gap-5 justify-between">
                    
                    {/* Stepper Grid Container */}
                    <div className="space-y-3">
                      <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest font-mono">MATCHING ENGINE PROCESS FLOW</div>
                      
                      {/* Stepper visual row */}
                      <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 relative">
                        {[
                          { id: "parsing", label: "JD Parsing", desc: "Synthesizing requirements" },
                          { id: "embedding", label: "Profile Prep", desc: "Normalize & map skills" },
                          { id: "matching", label: "Core Matching", desc: "LLM scoring matrices" },
                          { id: "validating", label: "Artifact Audit", desc: "Excel integrity checks" },
                          { id: "completed", label: "Finalized", desc: "Roster signed & ready" }
                        ].map((step, idx) => {
                          const currentStage = pipelineProgress.stage || "idle";
                          const status = pipelineProgress.status;
                          
                          // Evaluate step state
                          let state: "completed" | "active" | "failed" | "pending" = "pending";
                          const stageOrder = ["parsing", "embedding", "matching", "validating", "completed"];
                          const currentIdx = stageOrder.indexOf(currentStage);
                          const stepIdx = stageOrder.indexOf(step.id);
                          
                          if (status === "failed" && currentStage === step.id) {
                            state = "failed";
                          } else if (status === "completed" || currentStage === "completed") {
                            state = "completed";
                          } else if (stepIdx < currentIdx) {
                            state = "completed";
                          } else if (stepIdx === currentIdx && status === "processing") {
                            state = "active";
                          }
                          
                          return (
                            <div key={step.id} className={`flex md:flex-col items-center md:items-start gap-3 p-3 rounded border transition-all ${
                              state === "active"
                                ? "bg-cyan-950/20 border-cyan-500/30 shadow-md shadow-cyan-950/10"
                                : state === "completed"
                                ? "bg-emerald-950/10 border-emerald-500/20 text-slate-300"
                                : state === "failed"
                                ? "bg-rose-950/20 border-rose-500/30 text-slate-300"
                                : "bg-slate-950/40 border-slate-900 text-slate-500"
                            }`}>
                              
                              {/* Step Node Icon */}
                              <div className={`h-8 w-8 rounded-full flex items-center justify-center font-mono text-xs font-bold shrink-0 ${
                                state === "completed"
                                  ? "bg-emerald-500 text-slate-950 font-bold"
                                  : state === "active"
                                  ? "bg-cyan-500 text-slate-950 animate-pulse border-2 border-cyan-400"
                                  : state === "failed"
                                  ? "bg-rose-500 text-slate-950 font-bold"
                                  : "bg-slate-900 border border-slate-800 text-slate-500"
                              }`}>
                                {state === "completed" ? (
                                  <Check className="h-4.5 w-4.5 stroke-[2.5]" />
                                ) : state === "failed" ? (
                                  <X className="h-4 w-4 stroke-[2.5]" />
                                ) : state === "active" ? (
                                  <RefreshCw className="h-4.5 w-4.5 animate-spin" />
                                ) : (
                                  idx + 1
                                )}
                              </div>
                              
                              {/* Text Info */}
                              <div className="space-y-0.5">
                                <h4 className={`text-xs font-black font-mono tracking-wide ${
                                  state === "active" ? "text-cyan-400" : state === "completed" ? "text-emerald-400" : state === "failed" ? "text-rose-400" : "text-slate-500"
                                }`}>
                                  {step.label}
                                </h4>
                                <p className="text-[9px] leading-snug font-mono line-clamp-2">{step.desc}</p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Live Progress bar */}
                    <div className="bg-[#1e293b]/40 border border-slate-850 p-4 rounded-lg space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Cpu className={`h-4 w-4 ${pipelineProgress.status === "processing" ? "text-cyan-400 animate-spin" : "text-slate-400"}`} />
                          <span className="text-xs font-bold text-slate-200 font-mono truncate">{pipelineProgress.currentStep}</span>
                        </div>
                        <span className="text-xs font-mono font-bold text-cyan-400">{pipelineProgress.progressPercent}%</span>
                      </div>
                      
                      <div className="w-full bg-slate-950 border border-slate-850 h-3 rounded-full overflow-hidden p-0.5">
                        <motion.div 
                          className="bg-gradient-to-r from-cyan-500 via-teal-500 to-emerald-500 h-full rounded-full"
                          animate={{ width: `${pipelineProgress.progressPercent}%` }}
                          transition={{ duration: 0.5 }}
                        />
                      </div>
                      
                      <div className="flex justify-between items-center text-[10px] text-slate-400 font-mono">
                        <span>Evaluated: <strong className="text-slate-200">{pipelineProgress.currentCandidateIndex}</strong> of <strong className="text-slate-200">{pipelineProgress.totalCandidates}</strong> Applicants</span>
                        <span>Platform: <span className="text-emerald-400 font-black">Server-side Google GenAI SDK</span></span>
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Spreadsheet Compliance Validation Box (4 Cols) */}
                  <div className="lg:col-span-4 bg-slate-950 rounded-lg border border-slate-850 p-4 flex flex-col justify-between gap-4">
                    <div className="space-y-3">
                      <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest font-mono">XLSX SUBMISSION ARTIFACT AUDIT</div>
                      
                      {/* Validation state visualization */}
                      {pipelineProgress.validationStatus ? (
                        <div className="space-y-2.5">
                          {/* File Details Row */}
                          <div className="flex items-center gap-2 bg-[#111827] border border-slate-850 p-2 rounded">
                            <FileSpreadsheet className="h-5 w-5 text-emerald-400" />
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-slate-200 font-mono truncate">ranked_candidates.xlsx</div>
                              <div className="text-[9px] text-slate-500 font-mono">Verified format: Excel Workbook (XLSX)</div>
                            </div>
                          </div>
                          
                          {/* Badge & Timestamp */}
                          <div className="flex items-center justify-between">
                            <span className="text-[9px] text-slate-500 font-mono">
                              Audit: {pipelineProgress.validationStatus.validatedAt ? new Date(pipelineProgress.validationStatus.validatedAt).toLocaleTimeString() : "Pending"}
                            </span>
                            
                            {pipelineProgress.validationStatus.status === "success" && (
                              <span className="flex items-center gap-1.5 px-2 py-0.5 text-[9px] font-bold font-mono bg-emerald-950 text-emerald-400 border border-emerald-800 rounded">
                                <ShieldCheck className="h-3.5 w-3.5" />
                                VALIDATED / PASS
                              </span>
                            )}
                            {pipelineProgress.validationStatus.status === "failed" && (
                              <span className="flex items-center gap-1.5 px-2 py-0.5 text-[9px] font-bold font-mono bg-rose-950 text-rose-400 border border-rose-800 rounded">
                                <ShieldAlert className="h-3.5 w-3.5" />
                                FAILED / NOMINAL
                              </span>
                            )}
                            {pipelineProgress.validationStatus.status === "pending" && (
                              <span className="flex items-center gap-1.5 px-2 py-0.5 text-[9px] font-bold font-mono bg-cyan-950 text-cyan-400 border border-cyan-800 rounded">
                                <RefreshCw className="h-3 w-3 animate-spin" />
                                IN-FLIGHT
                              </span>
                            )}
                          </div>
                          
                          <p className="text-[11px] text-slate-300 leading-relaxed font-mono">
                            {pipelineProgress.validationStatus.message}
                          </p>

                          {/* Failures list box */}
                          {pipelineProgress.validationStatus.errors && pipelineProgress.validationStatus.errors.length > 0 && (
                            <div className="bg-rose-950/20 border border-rose-900/30 rounded p-2.5 max-h-[120px] overflow-y-auto space-y-1">
                              <div className="text-[9px] font-black uppercase text-rose-400 font-mono">Data Anomalies Highlighted:</div>
                              {pipelineProgress.validationStatus.errors.map((err, i) => (
                                <div key={i} className="text-[9px] font-mono text-rose-300 leading-snug flex items-start gap-1">
                                  <span className="text-rose-500 shrink-0">•</span>
                                  <span>{err}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="py-6 text-center text-slate-500 italic text-[11px] font-mono">
                          No pipeline validation run recorded in database store.
                        </div>
                      )}
                    </div>

                    {/* Download spreadsheet helper */}
                    <a
                      href="/api/export-xlsx"
                      className="w-full bg-[#1e293b] hover:bg-[#2e3e56] text-slate-200 hover:text-white border border-slate-800 py-2 px-3 rounded text-[11px] font-bold font-mono transition-all flex items-center justify-center gap-1.5 shadow-md"
                    >
                      <FileCheck className="h-4 w-4 text-emerald-400" />
                      <span>Download Roster ({candidates.length} Profiles)</span>
                    </a>
                  </div>
                </div>

                {/* Live Stream Logs footer bar inside dashboard */}
                {pipelineProgress.logs.length > 0 && (
                  <div className="border-t border-slate-850 bg-slate-950/80 px-5 py-2.5 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-1.5 shrink-0 text-cyan-400 font-bold text-[10px] font-mono uppercase">
                      <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 animate-ping"></span>
                      Latest Engine Log:
                    </div>
                    <div className="text-[11px] font-mono text-slate-300 truncate flex-1 text-left">
                      {pipelineProgress.logs[pipelineProgress.logs.length - 1]}
                    </div>
                    <button
                      onClick={() => setShowConsole(true)}
                      className="text-[10px] font-mono font-bold text-slate-400 hover:text-cyan-400 transition-colors underline shrink-0 flex items-center gap-1"
                    >
                      <TerminalIcon className="h-3 w-3" />
                      Expand Diagnostic Monitor
                    </button>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Header Summary Dashboard Cards */}
        <section id="summary-cards" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="bg-[#1e293b] border border-slate-800 rounded-lg p-5 flex items-center justify-between transition-all duration-300 hover:border-slate-700 hover:bg-[#24334a] shadow-lg">
            <div className="space-y-1.5">
              <span className="text-xs font-bold uppercase tracking-widest text-slate-500 font-mono">Total Applicants</span>
              <h4 className="text-3xl font-black text-white font-mono">{candidates.length}</h4>
              <p className="text-xs text-slate-400 font-mono">Loaded profiles in registry</p>
            </div>
            <div className="h-11 w-11 rounded bg-[#020617]/50 text-slate-400 border border-slate-800/80 flex items-center justify-center">
              <Users className="h-5.5 w-5.5" />
            </div>
          </div>

          <div className="bg-[#1e293b] border border-slate-800 rounded-lg p-5 flex items-center justify-between transition-all duration-300 hover:border-slate-700 hover:bg-[#24334a] shadow-lg">
            <div className="space-y-1.5">
              <span className="text-xs font-bold uppercase tracking-widest text-slate-500 font-mono">High Match Recommendation</span>
              <h4 className="text-3xl font-black text-emerald-400 font-mono">
                {candidates.filter(c => c.matchResult?.recommendation === "Highly Recommended").length}
              </h4>
              <p className="text-xs text-slate-400 font-mono">Confidence threshold &gt; 88%</p>
            </div>
            <div className="h-11 w-11 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center">
              <Award className="h-5.5 w-5.5" />
            </div>
          </div>

          <div className="bg-[#1e293b] border border-slate-800 rounded-lg p-5 flex items-center justify-between transition-all duration-300 hover:border-slate-700 hover:bg-[#24334a] shadow-lg">
            <div className="space-y-1.5">
              <span className="text-xs font-bold uppercase tracking-widest text-slate-500 font-mono">Avg Confidence Score</span>
              <h4 className="text-3xl font-black text-blue-400 font-mono">
                {candidates.length > 0 
                  ? Math.round(candidates.reduce((acc, curr) => acc + (curr.matchResult?.overallMatchScore || 0), 0) / candidates.length)
                  : 0}%
              </h4>
              <p className="text-xs text-slate-400 font-mono">Normalized criteria weighted mean</p>
            </div>
            <div className="h-11 w-11 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20 flex items-center justify-center">
              <TrendingUp className="h-5.5 w-5.5" />
            </div>
          </div>

          <div className="bg-emerald-950/20 border border-emerald-500/30 rounded-lg p-5 flex items-center justify-between hover:bg-emerald-950/35 transition-all duration-300 hover:border-emerald-500/50 shadow-lg text-white">
            <div className="space-y-2">
              <span className="text-xs font-bold uppercase tracking-widest text-emerald-400 font-mono">Export Roster</span>
              <h4 className="text-sm font-bold text-slate-200 font-mono">ranked_candidates.xlsx</h4>
              <a 
                href="/api/export-xlsx"
                className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 rounded text-xs font-bold transition-all border border-emerald-500/30"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-indigo-100" />
                <span>Download Report</span>
              </a>
            </div>
            <div className="h-11 w-11 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center">
              <FileSpreadsheet className="h-6 w-6" />
            </div>
          </div>
        </section>

        {/* Core Workspace Sections */}
        {activeTab === "candidates" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            
            {/* Left Column: Job Description and Controls (5 Cols) */}
            <section id="job-control-panel" className="lg:col-span-5 flex flex-col gap-6">
              
              {/* Job Description Information */}
              <div className="bg-[#111827] border border-slate-800 rounded-lg shadow-lg overflow-hidden">
                <div className="bg-[#1e293b] px-5 py-3 border-b border-slate-800 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Briefcase className="h-4 w-4 text-slate-400" />
                    <span className="text-xs font-bold uppercase tracking-widest text-slate-300 font-mono">Active Job Description</span>
                  </div>
                  <button
                    onClick={() => setIsEditingJD(!isEditingJD)}
                    className="text-xs font-bold text-emerald-400 hover:text-emerald-300 transition-all flex items-center gap-1.5 font-mono"
                  >
                    <Sliders className="h-3 w-3" />
                    <span>{isEditingJD ? "Cancel" : "Modify"}</span>
                  </button>
                </div>

                {isEditingJD ? (
                  <form onSubmit={handleSaveJD} className="p-5 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5 font-mono">Job Title</label>
                        <input 
                          type="text" 
                          value={jdTitle} 
                          onChange={(e) => setJdTitle(e.target.value)}
                          className="w-full text-xs px-3 py-2 bg-[#020617] border border-slate-800 rounded text-slate-300 focus:outline-none focus:border-emerald-500 font-mono transition-all" 
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5 font-mono">Company</label>
                        <input 
                          type="text" 
                          value={jdCompany} 
                          onChange={(e) => setJdCompany(e.target.value)}
                          className="w-full text-xs px-3 py-2 bg-[#020617] border border-slate-800 rounded text-slate-300 focus:outline-none focus:border-emerald-500 font-mono transition-all" 
                          required
                        />
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5 font-mono">Location</label>
                        <input 
                          type="text" 
                          value={jdLocation} 
                          onChange={(e) => setJdLocation(e.target.value)}
                          className="w-full text-xs px-3 py-2 bg-[#020617] border border-slate-800 rounded text-slate-300 focus:outline-none focus:border-emerald-500 font-mono transition-all" 
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5 font-mono">Min Exp (Years)</label>
                        <input 
                          type="number" 
                          value={jdMinExp} 
                          onChange={(e) => setJdMinExp(Number(e.target.value))}
                          className="w-full text-xs px-3 py-2 bg-[#020617] border border-slate-800 rounded text-slate-300 focus:outline-none focus:border-emerald-500 font-mono transition-all" 
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5 font-mono">Education Requirement</label>
                      <input 
                        type="text" 
                        value={jdEducation} 
                        onChange={(e) => setJdEducation(e.target.value)}
                        className="w-full text-xs px-3 py-2 bg-[#020617] border border-slate-800 rounded text-slate-300 focus:outline-none focus:border-emerald-500 font-mono transition-all" 
                        placeholder="M.S. or Ph.D. in Computer Science"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5 font-mono">Summary / Context</label>
                      <textarea 
                        value={jdSummary} 
                        onChange={(e) => setJdSummary(e.target.value)}
                        rows={3}
                        className="w-full text-xs px-3 py-2 bg-[#020617] border border-slate-800 rounded text-slate-300 focus:outline-none focus:border-emerald-500 font-mono resize-none transition-all" 
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5 font-mono">Required Skills (Comma-separated)</label>
                      <input 
                        type="text" 
                        value={jdRequiredSkills} 
                        onChange={(e) => setJdRequiredSkills(e.target.value)}
                        className="w-full text-xs px-3 py-2 bg-[#020617] border border-slate-800 rounded text-slate-300 focus:outline-none focus:border-emerald-500 font-mono transition-all" 
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5 font-mono">Preferred Skills (Comma-separated)</label>
                      <input 
                        type="text" 
                        value={jdPreferredSkills} 
                        onChange={(e) => setJdPreferredSkills(e.target.value)}
                        className="w-full text-xs px-3 py-2 bg-[#020617] border border-slate-800 rounded text-slate-300 focus:outline-none focus:border-emerald-500 font-mono transition-all" 
                      />
                    </div>

                    <button 
                      type="submit"
                      className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2 px-4 rounded text-xs transition-all border border-emerald-500/30"
                    >
                      Save Configuration
                    </button>
                  </form>
                ) : (
                  <div className="p-5 space-y-4">
                    <div className="space-y-1">
                      <h3 className="text-lg font-bold text-white tracking-tight">{jobDescription?.title}</h3>
                      <p className="text-xs text-slate-400 font-semibold flex items-center gap-2">
                        <Building className="h-3.5 w-3.5 text-slate-500" />
                        <span>{jobDescription?.company}</span>
                        <span className="text-slate-700">•</span>
                        <MapPin className="h-3.5 w-3.5 text-slate-500" />
                        <span>{jobDescription?.location}</span>
                      </p>
                    </div>

                    <p className="text-xs text-slate-400 font-mono leading-relaxed bg-[#020617] p-3.5 border border-slate-800/80 rounded-lg">
                      {jobDescription?.summary}
                    </p>

                    <div className="grid grid-cols-2 gap-4 border-y border-slate-800/80 py-3.5">
                      <div>
                        <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest font-mono mb-1">Experience Level</span>
                        <span className="text-xs font-bold text-slate-300 font-mono">{jobDescription?.minExperienceYears}+ Years Exp</span>
                      </div>
                      <div>
                        <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest font-mono mb-1">Education Level</span>
                        <span className="text-xs font-bold text-slate-300 truncate block max-w-full font-mono" title={jobDescription?.educationRequired}>
                          {jobDescription?.educationRequired}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest font-mono mb-1.5">Mandatory Skills</span>
                        <div className="flex flex-wrap gap-1.5">
                          {jobDescription?.requiredSkills.map((s, idx) => (
                            <span key={idx} className="bg-emerald-500/10 text-emerald-400 text-[10px] font-bold font-mono px-2.5 py-1 rounded border border-emerald-500/20">
                              {s}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div>
                        <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest font-mono mb-1.5">Preferred Parameters</span>
                        <div className="flex flex-wrap gap-1.5">
                          {jobDescription?.preferredSkills.map((s, idx) => (
                            <span key={idx} className="bg-blue-500/10 text-blue-400 text-[10px] font-bold font-mono px-2.5 py-1 rounded border border-blue-500/20">
                              {s}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Discovery Engine Control Box */}
              <div className="bg-[#111827] border border-slate-800 rounded-lg p-5 flex flex-col gap-4 shadow-lg">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4.5 w-4.5 text-emerald-400" />
                  <span className="text-xs font-bold uppercase tracking-widest text-slate-300 font-mono">AI Score Pipeline Orchestrator</span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed font-mono">
                  Triggers the semantic similarities, experience correlation, educational alignment, signal aggregation, and weights models to generate perfect matching recommendations.
                </p>

                <div className="space-y-2 pt-2">
                  <button
                    id="trigger-pipeline-btn"
                    onClick={handleTriggerPipeline}
                    disabled={pipelineProgress.status === "processing"}
                    className={`w-full font-bold py-3 px-4 rounded text-xs transition-all flex items-center justify-center gap-2 border font-mono ${
                      pipelineProgress.status === "processing"
                        ? "bg-emerald-950/40 text-emerald-500/60 border-emerald-800/40 cursor-not-allowed"
                        : "bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-500/30 shadow-md shadow-emerald-950/20"
                    }`}
                  >
                    <Cpu className={`h-4 w-4 ${pipelineProgress.status === "processing" ? "animate-spin" : ""}`} />
                    <span>{pipelineProgress.status === "processing" ? "Pipeline Processing..." : "Execute AI Matching Engine"}</span>
                  </button>

                  <a
                    id="download-xlsx-btn"
                    href="/api/export-xlsx"
                    className="w-full bg-[#020617] border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white font-bold py-3 px-4 rounded text-xs transition-all flex items-center justify-center gap-2 font-mono"
                  >
                    <FileSpreadsheet className="h-4 w-4 text-emerald-400" />
                    <span>Download Submission Roster (XLSX)</span>
                  </a>
                </div>
              </div>

              {/* Evaluation Weights Reference Card */}
              <div className="bg-[#111827] border border-slate-800 rounded-lg p-5 text-slate-300 shadow-lg">
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500 font-mono">Decision Rules Matrix</span>
                <h4 className="text-sm font-bold text-white mt-1 mb-3">Suggested Scoring Weights</h4>
                <div className="space-y-2.5">
                  {[
                    { label: "Semantic Similarity", wt: "35%", color: "bg-blue-500" },
                    { label: "Technical Skills Matrix", wt: "25%", color: "bg-emerald-500" },
                    { label: "Experience Criteria", wt: "15%", color: "bg-sky-500" },
                    { label: "Education Level", wt: "10%", color: "bg-violet-500" },
                    { label: "Redrob Candidate Signals", wt: "10%", color: "bg-pink-500" },
                    { label: "Geographic Location Match", wt: "5%", color: "bg-amber-500" }
                  ].map((item, idx) => (
                    <div key={idx} className="space-y-1">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="text-slate-400 flex items-center gap-1.5 font-mono">
                          <span className={`h-1.5 w-1.5 rounded-full ${item.color}`} />
                          {item.label}
                        </span>
                        <span className="text-white font-bold font-mono">{item.wt}</span>
                      </div>
                      <div className="w-full bg-[#020617] border border-slate-800/50 h-1.5 rounded overflow-hidden">
                        <div className={`${item.color} h-full`} style={{ width: item.wt }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Right Column: Candidate Roster and Detail (7 Cols) */}
            <section id="candidates-roster" className="lg:col-span-7 flex flex-col gap-6">
              
              {/* Filter and search block */}
              <div className="bg-[#111827] border border-slate-800 rounded-lg p-4 shadow-lg flex flex-col md:flex-row gap-4 items-center justify-between">
                <div className="relative w-full md:w-72">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                  <input
                    id="search-input"
                    type="text"
                    placeholder="Search candidates, skills, summary..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 text-xs bg-[#020617] border border-slate-800 rounded text-slate-300 focus:outline-none focus:border-emerald-500 font-mono transition-all"
                  />
                </div>

                <div className="flex items-center gap-3 w-full md:w-auto">
                  <div className="flex items-center gap-2 w-full md:w-auto">
                    <SlidersHorizontal className="h-3.5 w-3.5 text-slate-500 flex-shrink-0" />
                    <select
                      id="filter-recommendation"
                      value={filterRec}
                      onChange={(e) => setFilterRec(e.target.value)}
                      className="text-xs bg-[#020617] border border-slate-800 p-2 rounded text-slate-300 focus:outline-none focus:border-emerald-500 font-mono w-full md:w-auto transition-all"
                    >
                      <option value="all">All Recommendations</option>
                      <option value="Highly Recommended">Highly Recommended</option>
                      <option value="Recommended">Recommended</option>
                      <option value="Consider">Consider</option>
                      <option value="Not Recommended">Not Recommended</option>
                    </select>
                  </div>

                  <select
                    id="sort-by"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className="text-xs bg-[#020617] border border-slate-800 p-2 rounded text-slate-300 focus:outline-none focus:border-emerald-500 font-mono w-full md:w-auto transition-all"
                  >
                    <option value="score">Sort by AI Score</option>
                    <option value="experience">Sort by Experience</option>
                    <option value="signals">Sort by Cognitive/Fit</option>
                  </select>
                </div>
              </div>

              {/* Candidate Roster Grid */}
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-widest font-mono px-2">
                  <span>Match Roster ({filteredCandidates.length} Active)</span>
                  <span>Weighted Confidence</span>
                </div>

                {filteredCandidates.length === 0 ? (
                  <div className="bg-[#111827] border border-slate-800 rounded-lg p-12 text-center text-slate-400 flex flex-col items-center justify-center gap-3 shadow-lg">
                    <Users className="h-10 w-10 text-slate-600 animate-pulse" />
                    <div>
                      <p className="font-bold text-white font-mono">No applicants found</p>
                      <p className="text-xs text-slate-500 font-mono mt-1">Try adjusting your filters or search keywords</p>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4">
                    {filteredCandidates.map((cand, idx) => {
                      const score = cand.matchResult?.overallMatchScore || 0;
                      const isSelected = selectedCandidate?.id === cand.id;
                      return (
                        <motion.div
                          id={`cand-card-${cand.id}`}
                          key={cand.id}
                          layoutId={`card-layout-${cand.id}`}
                          onClick={() => setSelectedCandidate(cand)}
                          whileHover={{ y: -2, transition: { duration: 0.1 } }}
                          className={`bg-[#111827] border rounded-lg p-5 shadow-lg cursor-pointer transition-all duration-250 relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-4 ${
                            isSelected ? "border-emerald-500 ring-2 ring-emerald-500/20" : "border-slate-800 hover:border-slate-700 hover:bg-[#1a2333]"
                          }`}
                        >
                          {/* Left Column info */}
                          <div className="flex items-start gap-3.5 flex-1 min-w-0">
                            <div className="h-11 w-11 rounded bg-[#020617] border border-slate-800 flex items-center justify-center text-slate-300 font-bold font-mono uppercase text-sm flex-shrink-0">
                              {cand.name.split(" ").map(n => n[0]).join("").substring(0, 2)}
                            </div>
                            <div className="space-y-1 flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <h4 className="text-sm font-bold text-white truncate font-mono">{cand.name}</h4>
                                <span className="text-[10px] font-bold text-slate-500 font-mono">[{cand.id}]</span>
                                {cand.redrobSignals.technicalVerify && (
                                  <ShieldCheck className="h-4 w-4 text-emerald-400" title="Redrob Verified Technical" />
                                )}
                              </div>
                              <p className="text-xs text-slate-400 font-mono truncate flex items-center gap-2">
                                <span>{cand.education.split("-")[0]}</span>
                                <span className="text-slate-700">•</span>
                                <span>{cand.experienceYears} Years Exp</span>
                              </p>
                              
                              {/* Highlight Matching Skills */}
                              <div className="flex flex-wrap gap-1 pt-1">
                                {cand.skills.slice(0, 5).map((skill, sIdx) => {
                                  const isMatched = isSkillMatched(skill);
                                  return (
                                    <span 
                                      key={sIdx} 
                                      className={`text-[9px] font-bold px-1.5 py-0.5 rounded font-mono ${
                                        isMatched 
                                          ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" 
                                          : "bg-slate-900 text-slate-500 border border-slate-800/80"
                                      }`}
                                    >
                                      {skill}
                                    </span>
                                  );
                                })}
                                {cand.skills.length > 5 && (
                                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-900 text-slate-500 border border-slate-800/80 font-mono">
                                    +{cand.skills.length - 5}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Right Column Score & Recommendation */}
                          <div className="flex md:flex-col items-center md:items-end justify-between md:justify-center gap-2.5 w-full md:w-auto md:border-l md:border-slate-800 md:pl-5 flex-shrink-0">
                            {cand.matchResult ? (
                              <>
                                <div className="flex items-center gap-2">
                                  <span className={`text-[10px] font-mono font-bold px-2.5 py-0.5 border rounded ${getRecommendationBadgeColor(cand.matchResult.recommendation)}`}>
                                    {cand.matchResult.recommendation}
                                  </span>
                                </div>
                                <div className="flex items-baseline gap-0.5">
                                  <span className="text-2xl font-black text-white font-mono tracking-tight">{score}</span>
                                  <span className="text-xs font-bold text-slate-500 font-mono">%</span>
                                </div>
                              </>
                            ) : (
                              <div className="text-xs text-slate-500 font-semibold italic flex items-center gap-1 font-mono">
                                <Clock className="h-3.5 w-3.5 animate-pulse text-slate-600" />
                                <span>Pending Evaluation</span>
                              </div>
                            )}
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>
          </div>
        )}

        {/* Register/Add Candidate Form Tab */}
        {activeTab === "add-candidate" && (
          <div className="max-w-3xl mx-auto w-full bg-[#111827] border border-slate-800 rounded-lg shadow-lg overflow-hidden">
            <div className="bg-[#1e293b] px-6 py-4 border-b border-slate-800 flex items-center gap-2">
              <UserPlus className="h-4.5 w-4.5 text-emerald-400" />
              <h2 className="text-sm font-bold text-white uppercase tracking-widest font-mono">Register Applicant Profile</h2>
            </div>

            <form onSubmit={handleAddCandidate} className="p-6 space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5 font-mono">Full Name</label>
                  <input
                    type="text"
                    required
                    value={candName}
                    onChange={(e) => setCandName(e.target.value)}
                    className="w-full text-xs px-3.5 py-2.5 bg-[#020617] border border-slate-800 rounded text-slate-300 focus:outline-none focus:border-emerald-500 font-mono transition-all"
                    placeholder="e.g. Liam Sterling"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5 font-mono">Email Address</label>
                  <input
                    type="email"
                    required
                    value={candEmail}
                    onChange={(e) => setCandEmail(e.target.value)}
                    className="w-full text-xs px-3.5 py-2.5 bg-[#020617] border border-slate-800 rounded text-slate-300 focus:outline-none focus:border-emerald-500 font-mono transition-all"
                    placeholder="liam@example.com"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5 font-mono">Phone Number</label>
                  <input
                    type="text"
                    value={candPhone}
                    onChange={(e) => setCandPhone(e.target.value)}
                    className="w-full text-xs px-3.5 py-2.5 bg-[#020617] border border-slate-800 rounded text-slate-300 focus:outline-none focus:border-emerald-500 font-mono transition-all"
                    placeholder="+1-555-0100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5 font-mono">Candidate Location</label>
                  <input
                    type="text"
                    value={candLocation}
                    onChange={(e) => setCandLocation(e.target.value)}
                    className="w-full text-xs px-3.5 py-2.5 bg-[#020617] border border-slate-800 rounded text-slate-300 focus:outline-none focus:border-emerald-500 font-mono transition-all"
                    placeholder="San Francisco, CA"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5 font-mono">Education Background</label>
                  <input
                    type="text"
                    value={candEducation}
                    onChange={(e) => setCandEducation(e.target.value)}
                    className="w-full text-xs px-3.5 py-2.5 bg-[#020617] border border-slate-800 rounded text-slate-300 focus:outline-none focus:border-emerald-500 font-mono transition-all"
                    placeholder="e.g. M.S. in Machine Learning - Stanford"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5 font-mono">Years of Experience</label>
                  <input
                    type="number"
                    value={candExpYears}
                    onChange={(e) => setCandExpYears(Number(e.target.value))}
                    className="w-full text-xs px-3.5 py-2.5 bg-[#020617] border border-slate-800 rounded text-slate-300 focus:outline-none focus:border-emerald-500 font-mono transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5 font-mono">Technical Skills (Comma-separated)</label>
                <input
                  type="text"
                  value={candSkills}
                  onChange={(e) => setCandSkills(e.target.value)}
                  className="w-full text-xs px-3.5 py-2.5 bg-[#020617] border border-slate-800 rounded text-slate-300 focus:outline-none focus:border-emerald-500 font-mono"
                  placeholder="Python, TensorFlow, PyTorch, SQL"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5 font-mono">Detailed Resume Summary / Professional Overview</label>
                <textarea
                  value={candSummary}
                  onChange={(e) => setCandSummary(e.target.value)}
                  rows={4}
                  className="w-full text-xs px-3.5 py-2.5 bg-[#020617] border border-slate-800 rounded text-slate-300 focus:outline-none focus:border-emerald-500 font-mono resize-none transition-all"
                  placeholder="Summarize candidate experience, RAG applications, models fine-tuned, cloud environments used..."
                />
              </div>

              {/* Redrob Cognitive and Behavioral signals */}
              <div className="bg-[#1e293b]/50 p-5 rounded-lg border border-slate-800/80 space-y-4 shadow-inner">
                <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono">Redrob Pre-Employment Signals</span>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5 font-mono">Skill Assessment Score (0-100)</label>
                    <input
                      type="number"
                      value={candAssessment}
                      onChange={(e) => setCandAssessment(Number(e.target.value))}
                      className="w-full text-xs px-3.5 py-2 bg-[#020617] border border-slate-800 rounded text-slate-300 focus:outline-none focus:border-emerald-500 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5 font-mono">Cognitive Aptitude (0-100)</label>
                    <input
                      type="number"
                      value={candCognitive}
                      onChange={(e) => setCandCognitive(Number(e.target.value))}
                      className="w-full text-xs px-3.5 py-2 bg-[#020617] border border-slate-800 rounded text-slate-300 focus:outline-none focus:border-emerald-500 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5 font-mono">Behavioral/Culture Fit (0-100)</label>
                    <input
                      type="number"
                      value={candBehavioral}
                      onChange={(e) => setCandBehavioral(Number(e.target.value))}
                      className="w-full text-xs px-3.5 py-2 bg-[#020617] border border-slate-800 rounded text-slate-300 focus:outline-none focus:border-emerald-500 font-mono"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-3 pt-1">
                  <input
                    type="checkbox"
                    id="tech-verify-check"
                    checked={candTechVerify}
                    onChange={(e) => setCandTechVerify(e.target.checked)}
                    className="h-4.5 w-4.5 border-slate-800 rounded bg-[#020617] checked:bg-emerald-500 checked:border-emerald-500 text-emerald-500 focus:ring-emerald-500"
                  />
                  <label htmlFor="tech-verify-check" className="text-xs font-bold text-slate-300 select-none font-mono">
                    Verified Technical Capabilities Flag
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveTab("candidates")}
                  className="bg-[#020617] border border-slate-800 hover:border-slate-700 text-slate-300 font-bold px-5 py-2.5 rounded text-xs transition-all font-mono"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-6 py-2.5 rounded text-xs transition-all border border-emerald-500/30 font-mono"
                >
                  Register Candidate & Recalculate
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Model Configurations Tab */}
        {activeTab === "settings" && (
          <div className="max-w-2xl mx-auto w-full bg-[#111827] border border-slate-800 rounded-lg shadow-lg p-6 space-y-6">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
              <Settings className="h-4.5 w-4.5 text-emerald-400" />
              <h2 className="text-sm font-bold text-white uppercase tracking-widest font-mono">Discovery Gateway Architecture</h2>
            </div>

            <div className="space-y-4">
              <div>
                <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest font-mono mb-1.5">Primary ML Model Selector</span>
                <div className="p-3.5 bg-[#020617] border border-slate-800 rounded-lg flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center">
                      <Cpu className="h-5 w-5" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-white font-mono">gemini-3.5-flash</h4>
                      <p className="text-[10px] text-slate-500 font-semibold font-mono">Server-side Evaluation Mode</p>
                    </div>
                  </div>
                  <span className="bg-emerald-500/10 text-emerald-400 text-[9px] font-bold font-mono px-2 py-0.5 rounded border border-emerald-500/20">
                    Active Gateway
                  </span>
                </div>
              </div>

              <div className="bg-amber-950/20 border border-amber-500/30 rounded-lg p-4 flex gap-3 text-amber-200">
                <Info className="h-5 w-5 text-amber-500 flex-shrink-0" />
                <div className="space-y-1">
                  <h4 className="text-xs font-bold font-mono text-amber-400">API Key Orchestration Notes</h4>
                  <p className="text-[11px] text-amber-300 leading-relaxed font-mono">
                    The platform automatically binds the secret <strong>GEMINI_API_KEY</strong> environment variable injected server-side. Under zero-key conditions, the platform implements a high-performance offline TF-IDF/Jaccard scoring simulator to protect against service latency.
                  </p>
                </div>
              </div>

              <div className="border-t border-slate-800 pt-4 space-y-3">
                <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest font-mono">Platform Capabilities</span>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    "Server-Side Embeddings",
                    "Custom Schema Validators",
                    "Telemetry API Tracker",
                    "Dynamic Excel Renderer"
                  ].map((cap, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-xs font-semibold text-slate-400">
                      <CheckCircle className="h-4 w-4 text-emerald-400" />
                      <span className="font-mono">{cap}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

      </main>

      {/* Candidate Spotlight Drawer Panel */}
      <AnimatePresence>
        {selectedCandidate && (
          <div className="fixed inset-0 z-50 overflow-hidden flex justify-end">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.6 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedCandidate(null)}
              className="absolute inset-0 bg-[#020617]/80 backdrop-blur-sm"
            />

            {/* Drawer container */}
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 300 }}
              className="relative w-full max-w-xl bg-[#0f172a] h-full shadow-2xl flex flex-col z-10 border-l border-slate-800"
            >
              {/* Header */}
              <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-[#111827]">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded bg-[#020617] border border-slate-800 flex items-center justify-center font-bold font-mono text-slate-300 uppercase">
                    {selectedCandidate.name.split(" ").map(n => n[0]).join("").substring(0, 2)}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white font-mono">{selectedCandidate.name}</h3>
                    <p className="text-xs text-slate-500 font-semibold font-mono">Profile ID: {selectedCandidate.id}</p>
                  </div>
                </div>
                <button
                  id="close-drawer-btn"
                  onClick={() => setSelectedCandidate(null)}
                  className="p-1.5 hover:bg-[#1e293b] text-slate-500 hover:text-slate-300 rounded transition-all"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Scrollable content */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                
                {/* Score Summary Metrics */}
                {selectedCandidate.matchResult ? (
                  <div className="bg-[#111827] border border-slate-800 text-slate-300 rounded-lg p-5 relative overflow-hidden shadow-lg">
                    <div className="absolute top-0 right-0 h-28 w-28 bg-emerald-500 rounded-full blur-3xl opacity-10"></div>
                    <div className="flex items-center justify-between">
                      <div className="space-y-1">
                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest font-mono">AI Match Score</span>
                        <div className="flex items-baseline gap-0.5">
                          <span className="text-4xl font-black text-white font-mono tracking-tight">
                            {selectedCandidate.matchResult.overallMatchScore}
                          </span>
                          <span className="text-xs font-bold text-emerald-400 font-mono">%</span>
                        </div>
                      </div>
                      <span className={`text-[10px] font-bold px-2.5 py-0.5 border rounded font-mono ${getRecommendationBadgeColor(selectedCandidate.matchResult.recommendation)}`}>
                        {selectedCandidate.matchResult.recommendation}
                      </span>
                    </div>

                    <div className="border-t border-slate-800/80 mt-4 pt-4">
                      <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest font-mono mb-1.5">Explainable AI Reasoning</span>
                      <p className="text-xs text-slate-300 leading-relaxed font-mono">
                        {selectedCandidate.matchResult.reasoning}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="bg-[#111827] border border-dashed border-slate-800 p-5 rounded-lg text-center text-slate-500 text-xs font-semibold font-mono">
                    Trigger matching pipeline to generate detailed insights
                  </div>
                )}

                {/* Subscores Bento Roster */}
                {selectedCandidate.matchResult && (
                  <div className="space-y-3">
                    <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest font-mono">Evaluation Dimensions</span>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                      {[
                        { label: "Semantic Sim", value: selectedCandidate.matchResult.semanticSimilarityScore, color: "text-blue-400", bg: "bg-[#020617] border border-slate-800" },
                        { label: "Skill Match", value: selectedCandidate.matchResult.skillMatchScore, color: "text-emerald-400", bg: "bg-[#020617] border border-slate-800" },
                        { label: "Experience Match", value: selectedCandidate.matchResult.experienceMatchScore, color: "text-cyan-400", bg: "bg-[#020617] border border-slate-800" },
                        { label: "Education Level", value: selectedCandidate.matchResult.educationMatchScore, color: "text-violet-400", bg: "bg-[#020617] border border-slate-800" },
                        { label: "Location Alignment", value: selectedCandidate.matchResult.locationMatchScore, color: "text-amber-400", bg: "bg-[#020617] border border-slate-800" },
                        { label: "Redrob Signals", value: selectedCandidate.matchResult.redrobSignalScore, color: "text-pink-400", bg: "bg-[#020617] border border-slate-800" }
                      ].map((item, idx) => (
                        <div key={idx} className={`${item.bg} p-3 rounded flex flex-col justify-between min-h-[72px]`}>
                          <span className="text-[10px] font-bold text-slate-500 uppercase truncate font-mono">{item.label}</span>
                          <span className={`text-lg font-black font-mono ${item.color}`}>{item.value}%</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Redrob Pre-Employment Signals detailed */}
                <div className="space-y-3 bg-[#111827] p-4 border border-slate-800 rounded-lg">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest font-mono">Redrob Pre-Employment Audit</span>
                    {selectedCandidate.redrobSignals.technicalVerify ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 font-mono">
                        <Check className="h-3 w-3" />
                        <span>Verified Tech</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-400 bg-slate-900 px-2 py-0.5 rounded border border-slate-800 font-mono">
                        <span>Self-Reported</span>
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-3 text-center pt-1.5 font-mono">
                    <div className="bg-[#020617] border border-slate-800/80 p-2.5 rounded">
                      <span className="block text-[9px] font-bold text-slate-500 uppercase truncate">Assessment</span>
                      <span className="text-sm font-bold text-slate-300">{selectedCandidate.redrobSignals.assessmentScore}</span>
                    </div>
                    <div className="bg-[#020617] border border-slate-800/80 p-2.5 rounded">
                      <span className="block text-[9px] font-bold text-slate-500 uppercase truncate">Cognitive</span>
                      <span className="text-sm font-bold text-slate-300">{selectedCandidate.redrobSignals.cognitiveAbility}</span>
                    </div>
                    <div className="bg-[#020617] border border-slate-800/80 p-2.5 rounded">
                      <span className="block text-[9px] font-bold text-slate-500 uppercase truncate">Culture Fit</span>
                      <span className="text-sm font-bold text-slate-300">{selectedCandidate.redrobSignals.behavioralFit}</span>
                    </div>
                  </div>
                </div>

                {/* Resume Overview block */}
                <div className="space-y-3 font-mono">
                  <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest font-mono">Professional Application Experience</span>
                  <div className="space-y-3.5 text-xs text-slate-400">
                    <div className="flex gap-2.5 items-start">
                      <MapPin className="h-4.5 w-4.5 text-slate-500 flex-shrink-0" />
                      <div>
                        <span className="block text-[9px] font-bold text-slate-500 uppercase font-mono">Current Location</span>
                        <span className="text-slate-200 font-mono">{selectedCandidate.location}</span>
                      </div>
                    </div>

                    <div className="flex gap-2.5 items-start">
                      <BookOpen className="h-4.5 w-4.5 text-slate-500 flex-shrink-0" />
                      <div>
                        <span className="block text-[9px] font-bold text-slate-500 uppercase font-mono">Education & Degree</span>
                        <span className="text-slate-200 font-mono">{selectedCandidate.education}</span>
                      </div>
                    </div>

                    <div className="flex gap-2.5 items-start">
                      <FileText className="h-4.5 w-4.5 text-slate-500 flex-shrink-0" />
                      <div>
                        <span className="block text-[9px] font-bold text-slate-500 uppercase font-mono">Experience Summary</span>
                        <p className="text-slate-300 font-mono leading-relaxed pt-1">{selectedCandidate.experienceSummary}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Candidate Skill set */}
                <div className="space-y-2 font-mono">
                  <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest">Applicant Skills Map</span>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedCandidate.skills.map((skill, sIdx) => {
                      const isMatched = isSkillMatched(skill);
                      return (
                        <span
                          key={sIdx}
                          className={`text-xs font-semibold px-2.5 py-1 rounded border font-mono ${
                            isMatched
                              ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                              : "bg-[#020617] text-slate-500 border-slate-800"
                          }`}
                        >
                          {skill}
                        </span>
                      );
                    })}
                  </div>
                </div>

                {/* Matched vs Missing parameters */}
                {selectedCandidate.matchResult && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-slate-800/80 pt-4 font-mono">
                    <div className="space-y-2">
                      <span className="block text-[10px] font-bold uppercase tracking-widest text-emerald-400 font-mono">Satisfied Parameters</span>
                      <div className="space-y-1.5">
                        {selectedCandidate.matchResult.matchedSkills.length > 0 ? (
                          selectedCandidate.matchResult.matchedSkills.map((s, idx) => (
                            <div key={idx} className="flex items-center gap-1.5 text-xs text-slate-300 font-mono">
                              <CheckCircle className="h-3.5 w-3.5 text-emerald-400" />
                              <span>{s}</span>
                            </div>
                          ))
                        ) : (
                          <span className="text-xs text-slate-500 font-medium italic font-mono">No direct keyword overlap</span>
                        )}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <span className="block text-[10px] font-bold uppercase tracking-widest text-amber-400 font-mono">Identified Gaps</span>
                      <div className="space-y-1.5">
                        {selectedCandidate.matchResult.missingSkills.length > 0 ? (
                          selectedCandidate.matchResult.missingSkills.map((s, idx) => (
                            <div key={idx} className="flex items-center gap-1.5 text-xs text-slate-300 font-mono">
                              <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
                              <span>{s}</span>
                            </div>
                          ))
                        ) : (
                          <span className="text-xs text-emerald-400 font-medium italic font-mono">Fully satisfies requirements</span>
                        )}
                      </div>
                    </div>
                  </div>
                )}

              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Sliding Telemetry Log Console (Diagnostic constraints) */}
      <AnimatePresence>
        {showConsole && (
          <motion.section
            id="console-terminal"
            initial={{ height: 0 }}
            animate={{ height: 480 }}
            exit={{ height: 0 }}
            className="fixed bottom-0 left-0 w-full bg-[#030712] border-t border-slate-800 shadow-2xl flex flex-col z-50 overflow-hidden font-mono text-xs"
          >
            {/* Console Header */}
            <div className="bg-[#111827] border-b border-slate-950 px-5 py-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 text-slate-200">
              <div className="flex items-center gap-2">
                <TerminalIcon className="h-4 w-4 text-emerald-400" />
                <span className="font-bold text-xs uppercase tracking-widest font-mono">Gateway Diagnostics Telemetry Monitor</span>
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse"></span>
              </div>
              
              {/* Header Actions */}
              <div className="flex flex-wrap items-center gap-4 font-mono text-xs">
                {/* Search */}
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500" />
                  <input
                    type="text"
                    placeholder="Search logs/payloads..."
                    value={logSearch}
                    onChange={(e) => setLogSearch(e.target.value)}
                    className="pl-8 pr-3 py-1 bg-slate-950 border border-slate-850 rounded text-[11px] text-slate-300 focus:outline-none focus:border-cyan-500 w-[180px] font-mono"
                  />
                  {logSearch && (
                    <button onClick={() => setLogSearch("")} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white font-mono">×</button>
                  )}
                </div>

                {/* Filters */}
                <div className="flex items-center gap-1 bg-slate-950 p-0.5 border border-slate-850 rounded">
                  {(["ALL", "INFO", "WARN", "ERROR", "DEBUG"] as const).map((level) => {
                    const isActive = logFilter === level;
                    return (
                      <button
                        key={level}
                        onClick={() => setLogFilter(level)}
                        className={`px-2 py-0.5 rounded text-[10px] font-black font-mono transition-colors ${
                          isActive
                            ? level === "ERROR"
                              ? "bg-rose-500 text-slate-950"
                              : level === "WARN"
                              ? "bg-amber-500 text-slate-950"
                              : level === "INFO"
                              ? "bg-cyan-500 text-slate-950"
                              : level === "DEBUG"
                              ? "bg-slate-400 text-slate-950"
                              : "bg-emerald-500 text-slate-950"
                            : "text-slate-400 hover:text-slate-200"
                        }`}
                      >
                        {level}
                      </button>
                    );
                  })}
                </div>

                {/* Clear and Close */}
                <div className="flex items-center gap-2 border-l border-slate-850 pl-3 font-mono">
                  <button
                    id="clear-logs-btn"
                    onClick={handleClearLogs}
                    className="hover:text-rose-400 text-slate-500 flex items-center gap-1 transition-all text-[11px] font-bold font-mono"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Clear</span>
                  </button>
                  <button
                    id="close-console-btn"
                    onClick={() => setShowConsole(false)}
                    className="p-1 hover:bg-[#1e293b] text-slate-500 hover:text-slate-300 rounded transition-all"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Logs Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-2 text-slate-400 font-mono bg-[#020617]">
              {(() => {
                const filteredLogs = systemLogs.filter(log => {
                  const matchLevel = logFilter === "ALL" || log.level === logFilter;
                  const matchText = !logSearch || 
                    log.message.toLowerCase().includes(logSearch.toLowerCase()) || 
                    (log.details && log.details.toLowerCase().includes(logSearch.toLowerCase())) ||
                    (log.stack && log.stack.toLowerCase().includes(logSearch.toLowerCase())) ||
                    (log.url && log.url.toLowerCase().includes(logSearch.toLowerCase()));
                  return matchLevel && matchText;
                });

                if (filteredLogs.length === 0) {
                  return (
                    <div className="text-slate-600 italic py-10 text-center text-xs">
                      {systemLogs.length === 0 
                        ? "Awaiting telemetry events... Execute the pipeline to capture full request-response logs."
                        : "No logs found matching active filter/search criteria."
                      }
                    </div>
                  );
                }

                return filteredLogs.map((log) => {
                  let levelColor = "text-slate-500";
                  let rowBorder = "border-transparent";
                  if (log.level === "INFO") levelColor = "text-cyan-400";
                  if (log.level === "WARN") levelColor = "text-amber-400";
                  if (log.level === "ERROR") {
                    levelColor = "text-rose-400 font-black";
                    rowBorder = "border-l-2 border-rose-500 pl-1.5";
                  }
                  if (log.level === "DEBUG") levelColor = "text-slate-400";
                  
                  const isExpanded = expandedLogId === log.id;

                  return (
                    <div 
                      key={log.id} 
                      className={`border-b border-slate-900/50 hover:bg-slate-900/40 rounded transition-all font-mono py-1.5 ${rowBorder}`}
                    >
                      {/* Interactive Header Row */}
                      <div 
                        onClick={() => setExpandedLogId(isExpanded ? null : log.id)}
                        className="flex items-start justify-between gap-4 cursor-pointer select-none"
                      >
                        <div className="flex items-start gap-1.5 min-w-0">
                          <span className="text-slate-600 shrink-0">[{log.timestamp ? log.timestamp.split("T")[1].substring(0, 8) : "--:--:--"}]</span>
                          <span className={`uppercase font-bold shrink-0 ${levelColor}`}>[{log.level}]</span>
                          <span className="text-slate-300 font-mono truncate">{log.message}</span>
                        </div>
                        <div className="flex items-center gap-2 text-[10px] text-slate-500 shrink-0 font-mono">
                          {log.durationMs !== undefined && (
                            <span className="text-emerald-500 font-black">({log.durationMs}ms)</span>
                          )}
                          <span>{(log.stack || log.details || log.method) ? (isExpanded ? "Collapse ▲" : "Details ▼") : ""}</span>
                        </div>
                      </div>

                      {/* Expanded Section */}
                      {isExpanded && (log.stack || log.details || log.method) && (
                        <div className="mt-3.5 mx-2 p-3.5 bg-slate-950 border border-slate-900 rounded space-y-3 font-mono text-[11px] leading-relaxed">
                          
                          {/* HTTP Request/Response Matrix */}
                          {log.method && (
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-2 border-b border-slate-900/60 font-mono text-slate-400">
                              <div>
                                <span className="text-[10px] text-slate-600 block">METHOD & ROUTE</span>
                                <span className="font-bold text-slate-300 font-mono">{log.method} {log.url}</span>
                              </div>
                              <div>
                                <span className="text-[10px] text-slate-600 block">STATUS CODE</span>
                                <span className={`font-bold font-mono ${log.statusCode && log.statusCode >= 400 ? "text-rose-400" : "text-emerald-400"}`}>
                                  {log.statusCode || "N/A"}
                                </span>
                              </div>
                              <div>
                                <span className="text-[10px] text-slate-600 block">CLIENT IP</span>
                                <span className="font-mono text-slate-300 font-semibold">{log.ip || "127.0.0.1"}</span>
                              </div>
                              <div className="col-span-2 sm:col-span-1">
                                <span className="text-[10px] text-slate-600 block">USER AGENT</span>
                                <span className="font-mono text-slate-400 truncate block max-w-xs font-mono" title={log.userAgent}>
                                  {log.userAgent || "Unknown Client"}
                                </span>
                              </div>
                            </div>
                          )}

                          {/* Request context / payload details */}
                          {log.details && (
                            <div className="space-y-1.5">
                              <span className="text-[10px] text-cyan-400 font-black font-mono block">REQUEST/STATE CONTEXT:</span>
                              <pre className="p-3 bg-[#030712] border border-slate-900 rounded text-slate-300 overflow-x-auto text-[10px] font-mono leading-relaxed whitespace-pre">
                                {log.details}
                              </pre>
                            </div>
                          )}

                          {/* Error Stack Trace Box */}
                          {log.stack && (
                            <div className="space-y-1.5">
                              <span className="text-[10px] text-rose-400 font-black font-mono block">STACK TRACE METADATA:</span>
                              <pre className="p-3 bg-[#1c1917] border border-rose-950/40 rounded text-rose-300/90 overflow-x-auto text-[10px] font-mono leading-relaxed whitespace-pre">
                                {log.stack}
                              </pre>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                });
              })()}
              <div ref={consoleBottomRef} />
            </div>
          </motion.section>
        )}
      </AnimatePresence>

    </div>
  );
}
