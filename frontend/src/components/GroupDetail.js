import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';

const GroupDetail = ({ user }) => {
  const { id } = useParams();
  const [group, setGroup] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [showSessionForm, setShowSessionForm] = useState(false);
  const [sessionForm, setSessionForm] = useState({
    title: '',
    description: '',
    session_date: '',
    duration: 60,
    location: ''
  });

  useEffect(() => {
    fetchGroupDetails();
    fetchGroupSessions();
  }, [id]);

  const fetchGroupDetails = async () => {
    try {
      // Since we don't have a specific endpoint, we'll fetch all groups and filter
      const response = await fetch('/api/groups', {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`
        }
      });
      const data = await response.json();
      const foundGroup = data.groups.find(g => g.id === parseInt(id));
      setGroup(foundGroup);
    } catch (error) {
      console.error('Error fetching group details:', error);
    }
  };

  const fetchGroupSessions = async () => {
    try {
      const response = await fetch('/api/sessions/upcoming', {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`
        }
      });
      const data = await response.json();
      const groupSessions = data.sessions.filter(s => s.group_id === parseInt(id));
      setSessions(groupSessions);
    } catch (error) {
      console.error('Error fetching sessions:', error);
    }
  };

  const handleCreateSession = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch('/api/sessions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          ...sessionForm,
          group_id: parseInt(id)
        })
      });

      const data = await response.json();

      if (response.ok) {
        alert('Session created successfully!');
        setShowSessionForm(false);
        setSessionForm({
          title: '',
          description: '',
          session_date: '',
          duration: 60,
          location: ''
        });
        fetchGroupSessions(); // Refresh sessions
      } else {
        alert(data.error || 'Error creating session');
      }
    } catch (error) {
      alert('Error creating session');
    }
  };

  if (!group) {
    return <div className="main-content">Loading group details...</div>;
  }

  return (
    <div className="main-content">
      <div style={{ maxWidth: '800px', margin: '0 auto' }}>
        {/* Group Header */}
        <div style={{ 
          background: 'white', 
          padding: '2rem', 
          borderRadius: '10px', 
          boxShadow: '0 5px 15px rgba(0,0,0,0.1)',
          marginBottom: '2rem'
        }}>
          <h1>{group.name}</h1>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '1rem' }}>
            <div>
              <p><strong>Course:</strong> {group.course_name} ({group.course_code})</p>
              <p><strong>Creator:</strong> {group.creator_name}</p>
              <p><strong>Members:</strong> {group.member_count}/{group.max_capacity}</p>
            </div>
            <div>
              <p><strong>Schedule:</strong> {group.meeting_schedule}</p>
              <p><strong>Location:</strong> {group.meeting_location}</p>
              <p><strong>Type:</strong> {group.is_public ? 'Public' : 'Private'}</p>
            </div>
          </div>
          <p style={{ marginTop: '1rem' }}><strong>Description:</strong> {group.description}</p>
        </div>

        {/* Sessions Section */}
        <div style={{ 
          background: 'white', 
          padding: '2rem', 
          borderRadius: '10px', 
          boxShadow: '0 5px 15px rgba(0,0,0,0.1)',
          marginBottom: '2rem'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h2>Upcoming Study Sessions</h2>
            <button 
              className="btn-primary"
              onClick={() => setShowSessionForm(true)}
            >
              Schedule New Session
            </button>
          </div>

          {/* Create Session Form */}
          {showSessionForm && (
            <div style={{ 
              background: '#f8f9fa', 
              padding: '1.5rem', 
              borderRadius: '8px', 
              marginBottom: '2rem' 
            }}>
              <h3>Schedule New Session</h3>
              <form onSubmit={handleCreateSession}>
                <div className="form-group">
                  <label>Session Title</label>
                  <input
                    type="text"
                    value={sessionForm.title}
                    onChange={(e) => setSessionForm({ ...sessionForm, title: e.target.value })}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label>Description</label>
                  <textarea
                    value={sessionForm.description}
                    onChange={(e) => setSessionForm({ ...sessionForm, description: e.target.value })}
                    rows="3"
                    style={{ width: '100%', padding: '0.75rem', border: '1px solid #ddd', borderRadius: '5px' }}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label>Date & Time</label>
                    <input
                      type="datetime-local"
                      value={sessionForm.session_date}
                      onChange={(e) => setSessionForm({ ...sessionForm, session_date: e.target.value })}
                      required
                    />
                  </div>
                  
                  <div className="form-group">
                    <label>Duration (minutes)</label>
                    <input
                      type="number"
                      value={sessionForm.duration}
                      onChange={(e) => setSessionForm({ ...sessionForm, duration: parseInt(e.target.value) })}
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label>Location</label>
                  <input
                    type="text"
                    value={sessionForm.location}
                    onChange={(e) => setSessionForm({ ...sessionForm, location: e.target.value })}
                    required
                  />
                </div>

                <div style={{ display: 'flex', gap: '1rem' }}>
                  <button type="submit" className="btn-primary">Create Session</button>
                  <button 
                    type="button" 
                    className="btn-secondary"
                    onClick={() => setShowSessionForm(false)}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Sessions List */}
          {sessions.length > 0 ? (
            <div className="sessions-list">
              {sessions.map(session => (
                <div key={session.id} className="session-card">
                  <h3>{session.title}</h3>
                  <p><strong>When:</strong> {new Date(session.session_date).toLocaleString()}</p>
                  <p><strong>Duration:</strong> {session.duration} minutes</p>
                  <p><strong>Location:</strong> {session.location}</p>
                  {session.description && <p><strong>Agenda:</strong> {session.description}</p>}
                  <p><strong>Created by:</strong> {session.creator_name}</p>
                </div>
              ))}
            </div>
          ) : (
            <p>No upcoming sessions scheduled for this group.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default GroupDetail;