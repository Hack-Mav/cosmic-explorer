import { useState, FormEvent } from 'react';
import { useAppDispatch } from '../../store/hooks';
import { setUser, setPreferences, logout } from '../../store/slices/userSlice';
import { apiService } from '../../services/api';
import { useNavigate } from 'react-router-dom';
import './UserDashboard.css';

interface ProfileSettingsProps {
  user: any;
}

export function ProfileSettings({ user }: ProfileSettingsProps) {
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isEditingPreferences, setIsEditingPreferences] = useState(false);
  const [profileData, setProfileData] = useState({
    firstName: user.profile?.firstName || '',
    lastName: user.profile?.lastName || '',
    institution: user.profile?.institution || '',
    bio: user.profile?.bio || '',
    website: user.profile?.website || '',
    researchInterests: user.profile?.researchInterests?.join(', ') || '',
  });
  const [preferences, setPreferencesData] = useState({
    language: user.preferences?.language || 'en',
    theme: user.preferences?.theme || 'dark',
  });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const handleProfileChange = (field: string, value: string) => {
    setProfileData(prev => ({ ...prev, [field]: value }));
  };

  const handlePreferenceChange = (field: string, value: string) => {
    setPreferencesData(prev => ({ ...prev, [field]: value }));
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setIsLoading(true);

    try {
      const updatedProfile = {
        profile: {
          ...profileData,
          researchInterests: profileData.researchInterests
            .split(',')
            .map((s: string) => s.trim())
            .filter((s: string) => s.length > 0),
        },
      };

      const response = await apiService.updateProfile(user.id, updatedProfile);
      dispatch(setUser(response.data));
      setMessage('Profile updated successfully');
      setIsEditingProfile(false);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSavePreferences = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setIsLoading(true);

    try {
      const response = await apiService.updatePreferences(user.id, preferences);
      dispatch(setUser(response.data));
      dispatch(setPreferences(preferences));
      setMessage('Preferences updated successfully');
      setIsEditingPreferences(false);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to update preferences');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await apiService.logout();
      dispatch(logout());
      navigate('/');
    } catch (err) {
      // Still logout locally even if API call fails
      dispatch(logout());
      navigate('/');
    }
  };

  return (
    <div className="profile-settings">
      {message && <div className="settings-success">{message}</div>}
      {error && <div className="settings-error">{error}</div>}

      {/* Account Information */}
      <div className="settings-section">
        <h2>Account Information</h2>
        <div className="info-grid">
          <div className="info-item">
            <span className="info-label">Username:</span>
            <span className="info-value">{user.username}</span>
          </div>
          <div className="info-item">
            <span className="info-label">Email:</span>
            <span className="info-value">{user.email}</span>
          </div>
          <div className="info-item">
            <span className="info-label">Role:</span>
            <span className="info-value role-badge">{user.role}</span>
          </div>
          <div className="info-item">
            <span className="info-label">Member since:</span>
            <span className="info-value">
              {new Date(user.createdAt).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </span>
          </div>
        </div>
      </div>

      {/* Profile Information */}
      <div className="settings-section">
        <div className="section-header">
          <h2>Profile Information</h2>
          {!isEditingProfile && (
            <button 
              className="edit-button"
              onClick={() => setIsEditingProfile(true)}
            >
              Edit
            </button>
          )}
        </div>

        {isEditingProfile ? (
          <form onSubmit={handleSaveProfile} className="settings-form">
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="firstName">First Name</label>
                <input
                  id="firstName"
                  type="text"
                  value={profileData.firstName}
                  onChange={(e) => handleProfileChange('firstName', e.target.value)}
                />
              </div>
              <div className="form-group">
                <label htmlFor="lastName">Last Name</label>
                <input
                  id="lastName"
                  type="text"
                  value={profileData.lastName}
                  onChange={(e) => handleProfileChange('lastName', e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="institution">Institution</label>
              <input
                id="institution"
                type="text"
                value={profileData.institution}
                onChange={(e) => handleProfileChange('institution', e.target.value)}
                placeholder="University or organization"
              />
            </div>

            <div className="form-group">
              <label htmlFor="website">Website</label>
              <input
                id="website"
                type="url"
                value={profileData.website}
                onChange={(e) => handleProfileChange('website', e.target.value)}
                placeholder="https://example.com"
              />
            </div>

            <div className="form-group">
              <label htmlFor="bio">Bio</label>
              <textarea
                id="bio"
                value={profileData.bio}
                onChange={(e) => handleProfileChange('bio', e.target.value)}
                placeholder="Tell us about yourself"
                rows={4}
              />
            </div>

            <div className="form-group">
              <label htmlFor="researchInterests">Research Interests</label>
              <input
                id="researchInterests"
                type="text"
                value={profileData.researchInterests}
                onChange={(e) => handleProfileChange('researchInterests', e.target.value)}
                placeholder="Comma-separated (e.g., Exoplanets, Black Holes)"
              />
            </div>

            <div className="form-actions">
              <button 
                type="button" 
                className="cancel-button"
                onClick={() => setIsEditingProfile(false)}
              >
                Cancel
              </button>
              <button 
                type="submit" 
                className="save-button"
                disabled={isLoading}
              >
                {isLoading ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        ) : (
          <div className="info-grid">
            <div className="info-item">
              <span className="info-label">Name:</span>
              <span className="info-value">
                {profileData.firstName || profileData.lastName
                  ? `${profileData.firstName} ${profileData.lastName}`.trim()
                  : 'Not set'}
              </span>
            </div>
            <div className="info-item">
              <span className="info-label">Institution:</span>
              <span className="info-value">{profileData.institution || 'Not set'}</span>
            </div>
            <div className="info-item full-width">
              <span className="info-label">Bio:</span>
              <span className="info-value">{profileData.bio || 'Not set'}</span>
            </div>
            <div className="info-item full-width">
              <span className="info-label">Research Interests:</span>
              <span className="info-value">{profileData.researchInterests || 'Not set'}</span>
            </div>
          </div>
        )}
      </div>

      {/* Preferences */}
      <div className="settings-section">
        <div className="section-header">
          <h2>Preferences</h2>
          {!isEditingPreferences && (
            <button 
              className="edit-button"
              onClick={() => setIsEditingPreferences(true)}
            >
              Edit
            </button>
          )}
        </div>

        {isEditingPreferences ? (
          <form onSubmit={handleSavePreferences} className="settings-form">
            <div className="form-group">
              <label htmlFor="language">Language</label>
              <select
                id="language"
                value={preferences.language}
                onChange={(e) => handlePreferenceChange('language', e.target.value)}
              >
                <option value="en">English</option>
                <option value="es">Spanish</option>
                <option value="fr">French</option>
                <option value="de">German</option>
                <option value="zh">Chinese</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="theme">Theme</label>
              <select
                id="theme"
                value={preferences.theme}
                onChange={(e) => handlePreferenceChange('theme', e.target.value)}
              >
                <option value="dark">Dark</option>
                <option value="light">Light</option>
              </select>
            </div>

            <div className="form-actions">
              <button 
                type="button" 
                className="cancel-button"
                onClick={() => setIsEditingPreferences(false)}
              >
                Cancel
              </button>
              <button 
                type="submit" 
                className="save-button"
                disabled={isLoading}
              >
                {isLoading ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        ) : (
          <div className="info-grid">
            <div className="info-item">
              <span className="info-label">Language:</span>
              <span className="info-value">{preferences.language.toUpperCase()}</span>
            </div>
            <div className="info-item">
              <span className="info-label">Theme:</span>
              <span className="info-value">{preferences.theme}</span>
            </div>
          </div>
        )}
      </div>

      {/* Danger Zone */}
      <div className="settings-section danger-zone">
        <h2>Account Actions</h2>
        <button className="logout-button" onClick={handleLogout}>
          Sign Out
        </button>
      </div>
    </div>
  );
}
