import { useState } from 'react';
import { educationalTours, EducationalTour } from '../../data/educationalTours';
import './TourModal.css';

interface EducationalToursListProps {
  onSelectTour: (tour: EducationalTour) => void;
  onClose: () => void;
}

export function EducationalToursList({ onSelectTour, onClose }: EducationalToursListProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('all');
  const [selectedAgeGroup, setSelectedAgeGroup] = useState<string>('all');

  const categories = ['all', ...Array.from(new Set(educationalTours.map(t => t.category)))];
  const difficulties = ['all', 'beginner', 'intermediate', 'advanced'];
  const ageGroups = ['all', 'children', 'teens', 'adults'];

  const filteredTours = educationalTours.filter(tour => {
    if (selectedCategory !== 'all' && tour.category !== selectedCategory) return false;
    if (selectedDifficulty !== 'all' && tour.difficulty !== selectedDifficulty) return false;
    if (selectedAgeGroup !== 'all' && tour.ageGroup !== selectedAgeGroup && tour.ageGroup !== 'all') return false;
    return true;
  });

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'beginner':
        return '#22c55e';
      case 'intermediate':
        return '#f59e0b';
      case 'advanced':
        return '#ef4444';
      default:
        return '#6b7280';
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content large" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Educational Tours</h2>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>

        <div className="modal-body">
          <div className="tours-filters">
            <div className="filter-group">
              <label>Category</label>
              <select 
                value={selectedCategory} 
                onChange={(e) => setSelectedCategory(e.target.value)}
              >
                {categories.map(cat => (
                  <option key={cat} value={cat}>
                    {cat === 'all' ? 'All Categories' : cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="filter-group">
              <label>Difficulty</label>
              <select 
                value={selectedDifficulty} 
                onChange={(e) => setSelectedDifficulty(e.target.value)}
              >
                {difficulties.map(diff => (
                  <option key={diff} value={diff}>
                    {diff === 'all' ? 'All Levels' : diff.charAt(0).toUpperCase() + diff.slice(1)}
                  </option>
                ))}
              </select>
            </div>

            <div className="filter-group">
              <label>Age Group</label>
              <select 
                value={selectedAgeGroup} 
                onChange={(e) => setSelectedAgeGroup(e.target.value)}
              >
                {ageGroups.map(age => (
                  <option key={age} value={age}>
                    {age === 'all' ? 'All Ages' : age.charAt(0).toUpperCase() + age.slice(1)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="educational-tours-grid">
            {filteredTours.length === 0 ? (
              <div className="empty-tours">
                <p>No tours match your filters</p>
              </div>
            ) : (
              filteredTours.map((tour) => (
                <div key={tour.id} className="educational-tour-card">
                  <div className="tour-card-header">
                    <h3>{tour.title}</h3>
                    <span 
                      className="difficulty-badge"
                      style={{ backgroundColor: getDifficultyColor(tour.difficulty) }}
                    >
                      {tour.difficulty}
                    </span>
                  </div>

                  <p className="tour-description">{tour.description}</p>

                  <div className="tour-meta">
                    <div className="tour-meta-item">
                      <span className="meta-label">Category:</span>
                      <span className="meta-value">{tour.category}</span>
                    </div>
                    <div className="tour-meta-item">
                      <span className="meta-label">Age Group:</span>
                      <span className="meta-value">{tour.ageGroup}</span>
                    </div>
                    <div className="tour-meta-item">
                      <span className="meta-label">Duration:</span>
                      <span className="meta-value">{tour.estimatedDuration} min</span>
                    </div>
                    <div className="tour-meta-item">
                      <span className="meta-label">Stops:</span>
                      <span className="meta-value">{tour.waypoints.length}</span>
                    </div>
                  </div>

                  <div className="learning-objectives">
                    <h4>Learning Objectives:</h4>
                    <ul>
                      {tour.learningObjectives.map((objective, index) => (
                        <li key={index}>{objective}</li>
                      ))}
                    </ul>
                  </div>

                  {tour.tags && tour.tags.length > 0 && (
                    <div className="tour-tags">
                      {tour.tags.map((tag: string, index: number) => (
                        <span key={index} className="tag">{tag}</span>
                      ))}
                    </div>
                  )}

                  <button 
                    className="start-tour-button"
                    onClick={() => onSelectTour(tour)}
                  >
                    Start Tour
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
