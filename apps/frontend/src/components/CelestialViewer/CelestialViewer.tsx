import { useEffect, useRef, useState } from 'react';
import {
  Viewer,
  Ion,
  Cartesian3,
  Math as CesiumMath,
  Color,
  ScreenSpaceEventHandler,
  ScreenSpaceEventType,
  defined,
} from 'cesium';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { setViewState, setSelectedObject } from '../../store/slices/visualizationSlice';
import './CelestialViewer.css';

// Set Cesium Ion access token (you'll need to replace this with your own token)
Ion.defaultAccessToken = 'your_cesium_ion_token_here';

interface CelestialViewerProps {
  onObjectSelect?: (objectId: string | null) => void;
}

function CelestialViewer({ onObjectSelect }: CelestialViewerProps) {
  const viewerRef = useRef<HTMLDivElement>(null);
  const cesiumViewerRef = useRef<Viewer | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const dispatch = useAppDispatch();
  const { showLabels, showOrbits } = useAppSelector(
    (state) => state.visualization
  );

  useEffect(() => {
    if (!viewerRef.current || cesiumViewerRef.current) return;

    try {
      // Initialize Cesium Viewer
      const viewer = new Viewer(viewerRef.current, {
        animation: false,
        baseLayerPicker: false,
        fullscreenButton: false,
        geocoder: false,
        homeButton: true,
        infoBox: true,
        sceneModePicker: true,
        selectionIndicator: true,
        timeline: false,
        navigationHelpButton: false,
        scene3DOnly: false,
      });

      // Configure the scene
      viewer.scene.globe.enableLighting = true;
      viewer.scene.globe.depthTestAgainstTerrain = false;

      // Set initial camera position (view of Earth from space)
      viewer.camera.setView({
        destination: Cartesian3.fromDegrees(0, 0, 20000000),
        orientation: {
          heading: CesiumMath.toRadians(0),
          pitch: CesiumMath.toRadians(-90),
          roll: 0,
        },
      });

      // Add click handler for object selection
      const handler = new ScreenSpaceEventHandler(viewer.scene.canvas);
      handler.setInputAction((movement: any) => {
        const pickedObject = viewer.scene.pick(movement.position);
        if (defined(pickedObject) && defined(pickedObject.id)) {
          const entityId = pickedObject.id.id;
          dispatch(setSelectedObject(entityId));
          if (onObjectSelect) {
            onObjectSelect(entityId);
          }
        } else {
          dispatch(setSelectedObject(null));
          if (onObjectSelect) {
            onObjectSelect(null);
          }
        }
      }, ScreenSpaceEventType.LEFT_CLICK);

      // Track camera changes
      viewer.camera.changed.addEventListener(() => {
        const position = viewer.camera.positionCartographic;
        dispatch(
          setViewState({
            position: {
              longitude: CesiumMath.toDegrees(position.longitude),
              latitude: CesiumMath.toDegrees(position.latitude),
              height: position.height,
            },
            zoom: viewer.camera.getMagnitude(),
            orientation: {
              heading: CesiumMath.toDegrees(viewer.camera.heading),
              pitch: CesiumMath.toDegrees(viewer.camera.pitch),
              roll: CesiumMath.toDegrees(viewer.camera.roll),
            },
          })
        );
      });

      cesiumViewerRef.current = viewer;
      setIsLoading(false);

      // Add sample celestial objects for demonstration
      addSampleCelestialObjects(viewer);
    } catch (error) {
      console.error('Error initializing Cesium viewer:', error);
      setIsLoading(false);
    }

    // Cleanup
    return () => {
      if (cesiumViewerRef.current) {
        cesiumViewerRef.current.destroy();
        cesiumViewerRef.current = null;
      }
    };
  }, [dispatch, onObjectSelect]);

  // Update labels visibility
  useEffect(() => {
    if (cesiumViewerRef.current) {
      cesiumViewerRef.current.entities.values.forEach((entity) => {
        if (entity.label) {
          (entity.label.show as any) = showLabels;
        }
      });
    }
  }, [showLabels]);

  // Update orbits visibility
  useEffect(() => {
    if (cesiumViewerRef.current) {
      cesiumViewerRef.current.entities.values.forEach((entity) => {
        if (entity.path) {
          (entity.path.show as any) = showOrbits;
        }
      });
    }
  }, [showOrbits]);

  return (
    <div className="celestial-viewer-container">
      {isLoading && (
        <div className="viewer-loading">
          <div className="loading-spinner"></div>
          <p>Loading 3D Visualization...</p>
        </div>
      )}
      <div ref={viewerRef} className="cesium-viewer" />
    </div>
  );
}

// Helper function to add sample celestial objects
function addSampleCelestialObjects(viewer: Viewer) {
  // Add Earth (already present as the globe)
  
  // Add Moon
  viewer.entities.add({
    id: 'moon',
    name: 'Moon',
    position: Cartesian3.fromDegrees(0, 0, 384400000), // Approximate distance
    point: {
      pixelSize: 10,
      color: Color.LIGHTGRAY,
    },
    label: {
      text: 'Moon',
      font: '14pt sans-serif',
      fillColor: Color.WHITE,
      outlineColor: Color.BLACK,
      outlineWidth: 2,
      style: 0,
      pixelOffset: new Cartesian3(0, -20, 0),
      showBackground: true,
      backgroundColor: Color.BLACK.withAlpha(0.7),
    },
  });

  // Add ISS (International Space Station)
  viewer.entities.add({
    id: 'iss',
    name: 'International Space Station',
    position: Cartesian3.fromDegrees(0, 0, 408000), // ~408km altitude
    point: {
      pixelSize: 8,
      color: Color.CYAN,
    },
    label: {
      text: 'ISS',
      font: '12pt sans-serif',
      fillColor: Color.CYAN,
      outlineColor: Color.BLACK,
      outlineWidth: 2,
      style: 0,
      pixelOffset: new Cartesian3(0, -15, 0),
      showBackground: true,
      backgroundColor: Color.BLACK.withAlpha(0.7),
    },
  });
}

export default CelestialViewer;
