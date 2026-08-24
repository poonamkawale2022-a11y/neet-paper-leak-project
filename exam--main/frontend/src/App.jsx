import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import FacultyPanel from './pages/FacultyPanel';
import StudentPanel from './pages/StudentPanel';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/faculty" replace />} />
          <Route path="faculty" element={<FacultyPanel />} />
          <Route path="student" element={<StudentPanel />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
