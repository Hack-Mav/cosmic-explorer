import { useState } from 'react';
import './TourModal.css';

export interface EducationalContent {
  title: string;
  facts: string[];
  didYouKnow?: string;
  vocabulary?: { term: string; definition: string }[];
  visualAnnotations?: {
    id: string;
    label: string;
    description: string;
    position: { x: number; y: number };
  }[];
  factSheets?: {
    category: string;
    items: { label: string; value: string }[];
  }[];
}

interface EducationalContentPanelProps {
  content: EducationalContent;
  ageGroup?: 'children' | 'teens' | 'adults' | 'all';
  onClose?: () => void;
}

export function EducationalContentPanel({ 
  content, 
  ageGroup = 'all',
  onClose 
}: EducationalContentPanelProps) {
  const [activeTab, setActiveTab] = useState<'facts' | 'vocabulary' | 'sheets'>('facts');
  const [expandedVocab, setExpandedVocab] = useState<string | null>(null);

  // Filter content based on age group
  const getFilteredContent = () => {
    const filtered = { ...content };

    // Simplify language for children
    if (ageGroup === 'children') {
      filtered.facts = filtered.facts.map(fact => 
        fact.replace(/approximately/gi, 'about')
            .replace(/celestial/gi, 'space')
            .replace(/terrestrial/gi, 'rocky')
      );
    }

    // Limit vocabulary complexity for children
    if (ageGroup === 'children' && filtered.vocabulary) {
      filtered.vocabulary = filtered.vocabulary.filter(v => 
        v.term.length < 15 && v.definition.split(' ').length < 20
      );
    }

    return filtered;
  };

  const filteredContent = getFilteredContent();

  const toggleVocabExpansion = (term: string) => {
    setExpandedVocab(expandedVocab === term ? null : term);
  };

  return (
    <div className="educational-content-panel">
      <div className="content-panel-header">
        <h3>{filteredContent.title}</h3>
        {onClose && (
          <button className="close-button" onClick={onClose}>×</button>
        )}
      </div>

      <div className="content-tabs">
        <button 
          className={`tab-button ${activeTab === 'facts' ? 'active' : ''}`}
          onClick={() => setActiveTab('facts')}
        >
          Facts
        </button>
        {filteredContent.vocabulary && filteredContent.vocabulary.length > 0 && (
          <button 
            className={`tab-button ${activeTab === 'vocabulary' ? 'active' : ''}`}
            onClick={() => setActiveTab('vocabulary')}
          >
            Vocabulary
          </button>
        )}
        {filteredContent.factSheets && filteredContent.factSheets.length > 0 && (
          <button 
            className={`tab-button ${activeTab === 'sheets' ? 'active' : ''}`}
            onClick={() => setActiveTab('sheets')}
          >
            Data
          </button>
        )}
      </div>

      <div className="content-body">
        {activeTab === 'facts' && (
          <div className="facts-section">
            <ul className="facts-list">
              {filteredContent.facts.map((fact, index) => (
                <li key={index} className="fact-item">
                  <span className="fact-bullet">•</span>
                  <span className="fact-text">{fact}</span>
                </li>
              ))}
            </ul>

            {filteredContent.didYouKnow && (
              <div className="did-you-know">
                <div className="dyk-header">
                  <span className="dyk-icon">💡</span>
                  <span className="dyk-title">Did You Know?</span>
                </div>
                <p className="dyk-text">{filteredContent.didYouKnow}</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'vocabulary' && filteredContent.vocabulary && (
          <div className="vocabulary-section">
            <div className="vocabulary-list">
              {filteredContent.vocabulary.map((item, index) => (
                <div 
                  key={index} 
                  className={`vocabulary-item ${expandedVocab === item.term ? 'expanded' : ''}`}
                  onClick={() => toggleVocabExpansion(item.term)}
                >
                  <div className="vocab-term">
                    <span className="term-text">{item.term}</span>
                    <span className="expand-icon">
                      {expandedVocab === item.term ? '−' : '+'}
                    </span>
                  </div>
                  {expandedVocab === item.term && (
                    <div className="vocab-definition">
                      {item.definition}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'sheets' && filteredContent.factSheets && (
          <div className="fact-sheets-section">
            {filteredContent.factSheets.map((sheet, index) => (
              <div key={index} className="fact-sheet">
                <h4 className="sheet-category">{sheet.category}</h4>
                <div className="sheet-items">
                  {sheet.items.map((item, itemIndex) => (
                    <div key={itemIndex} className="sheet-item">
                      <span className="item-label">{item.label}:</span>
                      <span className="item-value">{item.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {ageGroup !== 'all' && (
        <div className="age-indicator">
          <span className="age-badge">
            {ageGroup === 'children' ? '👶 Kids' : ageGroup === 'teens' ? '🎓 Teens' : '👨‍🎓 Adults'}
          </span>
        </div>
      )}
    </div>
  );
}
