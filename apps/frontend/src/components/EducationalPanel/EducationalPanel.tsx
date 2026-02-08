import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatContentForAge, AgeGroup } from '../../utils/contentFilter';
import './EducationalPanel.css';

interface EducationalContent {
  title: string;
  facts: string[];
  didYouKnow?: string;
  vocabulary?: { term: string; definition: string }[];
}

interface EducationalPanelProps {
  content: EducationalContent;
  objectId: string;
  ageGroup?: AgeGroup;
  showAnnotations?: boolean;
}

export function EducationalPanel({ 
  content, 
  objectId: _objectId, 
  ageGroup = 'all',
  showAnnotations = true 
}: EducationalPanelProps) {
  const { t } = useTranslation();
  const [isExpanded, setIsExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState<'facts' | 'vocabulary'>('facts');

  const formattedContent = formatContentForAge(content, ageGroup);

  return (
    <div className="educational-panel">
      <div className="educational-header">
        <h3 className="educational-title">{formattedContent.title}</h3>
        <span className="age-group-badge">{t(`education.ageGroup.${ageGroup}`)}</span>
      </div>

      <div className="educational-tabs">
        <button
          className={`tab-button ${activeTab === 'facts' ? 'active' : ''}`}
          onClick={() => setActiveTab('facts')}
        >
          {t('education.facts')}
        </button>
        {formattedContent.vocabulary && formattedContent.vocabulary.length > 0 && (
          <button
            className={`tab-button ${activeTab === 'vocabulary' ? 'active' : ''}`}
            onClick={() => setActiveTab('vocabulary')}
          >
            {t('education.vocabulary')}
          </button>
        )}
      </div>

      <div className="educational-content">
        {activeTab === 'facts' && (
          <div className="facts-section">
            <ul className="facts-list">
              {formattedContent.facts.slice(0, isExpanded ? undefined : 3).map((fact, index) => (
                <li key={index} className="fact-item">
                  <span className="fact-bullet">•</span>
                  <span className="fact-text">{fact}</span>
                </li>
              ))}
            </ul>

            {formattedContent.facts.length > 3 && (
              <button 
                className="expand-button"
                onClick={() => setIsExpanded(!isExpanded)}
              >
                {isExpanded ? t('education.showLess') : t('education.showMore')}
              </button>
            )}

            {formattedContent.didYouKnow && (
              <div className="did-you-know">
                <div className="did-you-know-header">
                  <span className="lightbulb-icon">💡</span>
                  <strong>{t('education.didYouKnow')}</strong>
                </div>
                <p className="did-you-know-text">{formattedContent.didYouKnow}</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'vocabulary' && formattedContent.vocabulary && (
          <div className="vocabulary-section">
            {formattedContent.vocabulary.map((item, index) => (
              <div key={index} className="vocabulary-item">
                <dt className="vocabulary-term">{item.term}</dt>
                <dd className="vocabulary-definition">{item.definition}</dd>
              </div>
            ))}
          </div>
        )}
      </div>

      {showAnnotations && (
        <div className="annotations-section">
          <button className="annotation-button">
            <span className="annotation-icon">📌</span>
            {t('education.annotations')}
          </button>
        </div>
      )}
    </div>
  );
}
