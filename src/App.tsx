import { Route, Routes } from 'react-router';
import { ClosetScreen } from './screens/ClosetScreen';
import { ItemFormScreen } from './screens/ItemFormScreen';

function App() {
  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900">
      <Routes>
        <Route path="/" element={<ClosetScreen />} />
        <Route path="/items/new" element={<ItemFormScreen />} />
        <Route path="/items/:id" element={<ItemFormScreen />} />
        <Route path="*" element={<ClosetScreen />} />
      </Routes>
    </div>
  );
}

export default App;
