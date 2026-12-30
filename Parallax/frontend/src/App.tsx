import React, { useState } from 'react';
import { MediaProvider } from './context/MediaContext';
import { LandingPage } from './components/LandingPage';
import { SetupWizard } from './components/SetupWizard';
import { DeviceCheck } from './components/DeviceCheck';
import { InterviewRoom } from './components/InterviewRoom';
import { FinalDashboard } from './components/FinalDashboard';
import { NavigationLayout } from './components/NavigationLayout';
import { PracticeView } from './components/PracticeView';
import { ProgressView } from './components/ProgressView';
import { VocabularyView } from './components/VocabularyView';
import { PlannerView } from './components/PlannerView';
import { ReplayView } from './components/ReplayView';
import { RisksView } from './components/RisksView';
import { DeliveryAnalysisView } from './components/DeliveryAnalysisView';

import { InterviewAutopsyView } from './components/InterviewAutopsyView';

type FlowStage = 'landing' | 'setup' | 'device_check' | 'interview' | 'dashboard';
type RoutePath = '/' | '/practice' | '/setup' | '/progress' | '/vocabulary' | '/interview-dna' | '/delivery-analysis' | '/risks' | '/replay' | '/planner';

export function App() {
  const [stage, setStage] = useState<FlowStage>('landing');
  const [currentRoute, setCurrentRoute] = useState<RoutePath>('/');
  const [session, setSession] = useState<any | null>(null);
  const [finalReport, setFinalReport] = useState<any | null>(null);

  const handleStartSetup = () => {
    setCurrentRoute('/setup');
    setStage('setup');
  };

  const handleNavigate = (route: string) => {
    setCurrentRoute(route as RoutePath);
    if (route === '/setup') {
      setStage('setup');
    } else if (route === '/') {
      setStage('landing');
    } else if (route === '/interview' && session) {
      setStage('interview');
    } else {
      // General sub-page routing inside NavigationLayout
      setStage('dashboard');
    }
  };

  const handleSessionCreated = (createdSession: any) => {
    setSession(createdSession);
    setStage('device_check');
  };

  const handleDeviceConfirmed = () => {
    setStage('interview');
  };

  const handleInterviewComplete = (report: any) => {
    setFinalReport(report);
    setStage('dashboard');
    setCurrentRoute('/interview-dna');
  };

  const handleRestart = () => {
    setSession(null);
    setFinalReport(null);
    setStage('landing');
    setCurrentRoute('/');
  };

  const [drillConfig, setDrillConfig] = useState<{ isDrill: boolean; title: string } | null>(null);

  const handleStartDrill = (drillTitle: string) => {
    const mockDrillSession = {
      session_id: `session_drill_${Date.now()}`,
      role_title: drillTitle,
      duration_minutes: 5,
      questions: [
        {
          id: `q_drill_1`,
          text: `Targeted Drill Question: Can you explain your technical approach to ${drillTitle}?`,
          type: 'technical',
          persona: 'AI Coach Lead',
          difficulty: 'medium',
          expected_concepts: [drillTitle, 'Performance', 'Best Practices'],
        },
      ],
    };
    setSession(mockDrillSession);
    setDrillConfig({ isDrill: true, title: drillTitle });
    setStage('interview');
  };

  // Immersive views (no sidebar)
  if (stage === 'device_check') {
    return (
      <MediaProvider>
        <div className="min-h-screen bg-slate-950 text-slate-100 font-sans">
          <DeviceCheck
            onConfirm={handleDeviceConfirmed}
            onBack={() => setStage('setup')}
          />
        </div>
      </MediaProvider>
    );
  }

  if (stage === 'interview' && session) {
    return (
      <MediaProvider>
        <div className="min-h-screen bg-slate-950 text-slate-100 font-sans">
          <InterviewRoom
            session={session}
            isDrill={!!drillConfig}
            drillTitle={drillConfig?.title}
            onInterviewComplete={handleInterviewComplete}
          />
        </div>
      </MediaProvider>
    );
  }

  // Standard Navigation Layout Views
  return (
    <MediaProvider>
      <NavigationLayout currentRoute={currentRoute} onNavigate={handleNavigate}>
        {currentRoute === '/setup' && (
          <SetupWizard
            onSessionCreated={handleSessionCreated}
            onCancel={handleRestart}
          />
        )}

        {currentRoute === '/practice' && <PracticeView onStartDrill={handleStartDrill} />}
        {currentRoute === '/progress' && <ProgressView onStartSkillDrill={handleStartDrill} />}
        {currentRoute === '/vocabulary' && <VocabularyView />}
        {currentRoute === '/planner' && <PlannerView />}
        {currentRoute === '/replay' && <ReplayView />}
        {currentRoute === '/risks' && <RisksView onStartDrill={handleStartDrill} />}
        {currentRoute === '/delivery-analysis' && <DeliveryAnalysisView />}
        {currentRoute === '/interview-dna' && (
          <InterviewAutopsyView report={finalReport} onStartNew={handleStartSetup} />
        )}

        {currentRoute === '/' && (
          finalReport ? (
            <FinalDashboard report={finalReport} onRestart={handleRestart} />
          ) : (
            <LandingPage onStart={handleStartSetup} />
          )
        )}
      </NavigationLayout>
    </MediaProvider>
  );
}

export default App;
