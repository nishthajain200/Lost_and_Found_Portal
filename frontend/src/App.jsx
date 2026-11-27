import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import Navbar from './components/Navbar.jsx';
import Home from './pages/Home.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import ReportItem from './pages/ReportItem.jsx';
import ItemDetail from './pages/ItemDetail.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Admin from './pages/Admin.jsx';

function Private({ children, admin }) {
  const { user, ready } = useAuth();
  if (!ready) return null;
  if (!user) return <Navigate to="/login" />;
  if (admin && user.role !== 'admin') return <Navigate to="/" />;
  return children;
}

export default function App() {
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/item/:id" element={<main className="container"><ItemDetail /></main>} />
        <Route path="/report/:type" element={<Private><main className="container"><ReportItem /></main></Private>} />
        <Route path="/dashboard" element={<Private><main className="container"><Dashboard /></main></Private>} />
        <Route path="/admin" element={<Private admin><main className="container"><Admin /></main></Private>} />
        <Route path="*" element={<main className="container"><p>Page not found.</p></main>} />
      </Routes>
      <footer className="footer">© {new Date().getFullYear()} FindItBack · Final Year B.Tech Project · React · Node · Express · Python · SQLite</footer>
    </>
  );
}
