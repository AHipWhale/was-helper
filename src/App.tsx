import { Route, Routes } from 'react-router';
import { TabLayout } from './components/TabBar';
import { BasketScreen } from './screens/BasketScreen';
import { ClosetScreen } from './screens/ClosetScreen';
import { ItemDetailScreen } from './screens/ItemDetailScreen';
import { GroupScreen } from './screens/GroupScreen';
import { HistoryScreen } from './screens/HistoryScreen';
import { ItemFormScreen } from './screens/ItemFormScreen';
import { LoadsScreen } from './screens/LoadsScreen';
import { MachineScreen } from './screens/MachineScreen';
import { ProgramFormScreen } from './screens/ProgramFormScreen';
import { RefreshScreen } from './screens/RefreshScreen';
import { SettingsScreen } from './screens/SettingsScreen';

function App() {
  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900">
      <Routes>
        <Route element={<TabLayout />}>
          <Route path="/" element={<ClosetScreen />} />
          <Route path="/basket" element={<BasketScreen />} />
          <Route path="/loads" element={<LoadsScreen />} />
          <Route path="/refresh" element={<RefreshScreen />} />
          <Route path="/settings" element={<SettingsScreen />} />
        </Route>
        <Route path="/items/new" element={<ItemFormScreen />} />
        <Route path="/items/:id" element={<ItemDetailScreen />} />
        <Route path="/items/:id/edit" element={<ItemFormScreen />} />
        <Route path="/loads/history" element={<HistoryScreen />} />
        <Route path="/groups/:groupId" element={<GroupScreen />} />
        <Route path="/settings/machine" element={<MachineScreen />} />
        <Route path="/settings/programs/new" element={<ProgramFormScreen />} />
        <Route path="/settings/programs/:id" element={<ProgramFormScreen />} />
        <Route path="*" element={<ClosetScreen />} />
      </Routes>
    </div>
  );
}

export default App;
