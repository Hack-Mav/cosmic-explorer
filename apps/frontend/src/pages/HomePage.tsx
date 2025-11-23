import { Link } from 'react-router-dom';
import './HomePage.css';

function HomePage() {
  return (
    <div className="home-page">
      <div className="hero-section">
        <h1 className="hero-title">Explore the Cosmos</h1>
        <p className="hero-subtitle">
          Interactive real-time astronomy platform for exploring celestial objects
        </p>
        <Link to="/explore" className="cta-button">
          Start Exploring
        </Link>
      </div>
    </div>
  );
}

export default HomePage;
