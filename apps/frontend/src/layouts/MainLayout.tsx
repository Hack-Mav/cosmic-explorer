import { Outlet, Link } from 'react-router-dom';
import './MainLayout.css';

function MainLayout() {
  return (
    <div className="main-layout">
      <header className="main-header">
        <div className="header-content">
          <h1 className="logo">
            <Link to="/">Cosmic Explorer</Link>
          </h1>
          <nav className="main-nav">
            <Link to="/" className="nav-link">Home</Link>
            <Link to="/explore" className="nav-link">Explore</Link>
            <Link to="/catalog" className="nav-link">Catalog</Link>
          </nav>
        </div>
      </header>
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}

export default MainLayout;
