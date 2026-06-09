import React, { useEffect } from 'react';
import { useGarakStore } from './store/useGarakStore';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import RunTest from './pages/RunTest';
import ApiSettings from './pages/ApiSettings';
import Models from './pages/Models';
import Reports from './pages/Reports';
import LiveTerminal from './pages/LiveTerminal';
import History from './pages/History';
import Settings from './pages/Settings';

export const App: React.FC = () => {
  const { activeTab, initializeStore, addTerminalOutput, setIsScanning, fetchReports } = useGarakStore();

  useEffect(() => {
    initializeStore();
  }, [initializeStore]);

  useEffect(() => {
    const electron = (window as any).electron;
    if (!electron) return;

    const unsubscribeData = electron.onTerminalData((data: string) => {
      addTerminalOutput(data);
    });

    const unsubscribeExit = electron.onTerminalExit(async (code: number) => {
      const exitMsg = `\r\n\x1b[36m> Process exited with code ${code}\x1b[0m\r\n`;
      addTerminalOutput(exitMsg);
      setIsScanning(false);
      setTimeout(async () => {
        await fetchReports();
      }, 500);
    });

    return () => {
      unsubscribeData();
      unsubscribeExit();
    };
  }, [addTerminalOutput, setIsScanning, fetchReports]);

  const renderActivePage = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard />;
      case 'run-test':
        return <RunTest />;
      case 'api-settings':
        return <ApiSettings />;
      case 'models':
        return <Models />;
      case 'reports':
        return <Reports />;
      case 'live-terminal':
        return <LiveTerminal />;
      case 'history':
        return <History />;
      case 'settings':
        return <Settings />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <Layout>
      {renderActivePage()}
    </Layout>
  );
};
export default App;
