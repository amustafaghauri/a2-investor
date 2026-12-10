import { KpiCards } from './KpiCards';
import { PerformanceChart } from './PerformanceChart';
import { ConstituentTable } from './ConstituentTable';
import { Leaderboard } from './Leaderboard';
import { WeeklyDrivers } from './WeeklyDrivers';

export function Dashboard() {
  return (
    <div className="space-y-5">
      <KpiCards />
      <PerformanceChart />
      <ConstituentTable />
      <div className="grid grid-cols-1 gap-5 2xl:grid-cols-2">
        <Leaderboard />
        <WeeklyDrivers />
      </div>
    </div>
  );
}