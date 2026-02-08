import { useState } from 'react';
import './TourModal.css';

export interface Annotation {
  id: string;
  label: string;
  description: string;
  position: { x: number; y: number };
  color?: string;
}

interface VisualAnnotationProps {
  annotations: Annotation[];
  containerWidth: number;
  containerHeight: number;
  onAnnotationClick?: (annotation: Annotation) => void;
}

export function VisualAnnotation({ 
  annotations, 
  containerWidth: _containerWidth, 
  containerHeight: _containerHeight,
  onAnnotationClick 
}: VisualAnnotationProps) {
  const [selectedAnnotation, setSelectedAnnotation] = useState<string | null>(null);
  const [hoveredAnnotation, setHoveredAnnotation] = useState<string | null>(null);

  const handleAnnotationClick = (annotation: Annotation) => {
    setSelectedAnnotation(selectedAnnotation === annotation.id ? null : annotation.id);
    if (onAnnotationClick) {
      onAnnotationClick(annotation);
    }
  };

  return (
    <div className="visual-annotations-container">
      {annotations.map((annotation) => {
        const isSelected = selectedAnnotation === annotation.id;
        const isHovered = hoveredAnnotation === annotation.id;
        const color = annotation.color || '#4a9eff';

        return (
          <div
            key={annotation.id}
            className={`annotation-marker ${isSelected ? 'selected' : ''} ${isHovered ? 'hovered' : ''}`}
            style={{
              left: `${annotation.position.x}%`,
              top: `${annotation.position.y}%`,
              borderColor: color,
            }}
            onClick={() => handleAnnotationClick(annotation)}
            onMouseEnter={() => setHoveredAnnotation(annotation.id)}
            onMouseLeave={() => setHoveredAnnotation(null)}
          >
            <div 
              className="annotation-dot"
              style={{ backgroundColor: color }}
            />
            <div 
              className="annotation-pulse"
              style={{ borderColor: color }}
            />
            
            {(isSelected || isHovered) && (
              <div className="annotation-tooltip">
                <div className="tooltip-header">
                  <span className="tooltip-label">{annotation.label}</span>
                </div>
                {isSelected && (
                  <div className="tooltip-description">
                    {annotation.description}
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
