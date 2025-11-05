import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

const Dashboard = ({ user }) => {
  const [userGroups, setUserGroups] = useState([]);
  const [upcomingSessions, setUpcomingSessions] = useState([]);
  const [recommendedGroups, setRecommendedGroups] = useState([]);

  useEffect(() => {
    // Fetch user's groups
    fetch('/api/groups/my-groups', {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('token')}`
      }
    })
    .then(res => res.json())
    .then(data => setUserGroups(data.groups || []));

    // Fetch upcoming sessions
    fetch('/api/sessions/upcoming', {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('token')}`
      }
    })
    .then(res => res.json())
    .then(data => setUpcomingSessions(data.sessions || []));

    // Fetch recommended groups
    fetch('/api/groups', {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('token')}`
      }
    })
    .then(res => res.json())
    .then(data => {
      // Simple recommendation: show public groups user hasn't joined
      const recommended = data.groups 
        ? data.groups.filter(group => 
            group.is_public && 
            !userGroups.some(userGroup => userGroup.id === group.id)
          ).slice(0, 3)
        : [];
      setRecommendedGroups(recommended);
    });
  }, [userGroups]);

  const stats = {
    totalGroups: userGroups.length,
    totalSessions: upcomingSessions.length,
    sessionsThisWeek: upcomingSessions.filter(s => {
      const sessionDate = new Date(s.session_date);
      const today = new Date();
      const weekFromNow = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
      return sessionDate <= weekFromNow;
    }).length
  };

  const joinGroup = async (groupId) => {
    try {
      const response = await fetch(`/api/groups/${groupId}/join`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`
        }
      });

      const data = await response.json();

      if (response.ok) {
        alert(data.message);
        // Refresh groups
        const groupsResponse = await fetch('/api/groups/my-groups', {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`
          }
        });
        const groupsData = await groupsResponse.json();
        setUserGroups(groupsData.groups || []);
      } else {
        alert(data.error);
      }
    } catch (error) {
      alert('Error joining group');
    }
  };

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1>Welcome back, {user.name}!</h1>
        <p>Here's your study overview</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <h3>{stats.totalGroups}</h3>
          <p>Study Groups</p>
        </div>
        <div className="stat-card">
          <h3>{stats.totalSessions}</h3>
          <p>Upcoming Sessions</p>
        </div>
        <div className="stat-card">
          <h3>{stats.sessionsThisWeek}</h3>
          <p>Sessions This Week</p>
        </div>
      </div>

      <div className="dashboard-sections">
        <div className="section">
          <h2>Your Study Groups</h2>
          {userGroups.length > 0 ? (
            <div className="groups-list">
              {userGroups.map(group => (
                <div key={group.id} className="group-card">
                  <h3>{group.name}</h3>
                  <p>{group.course_name} ({group.course_code})</p>
                  <p>Created by: {group.creator_name}</p>
                  <span className={`status ${group.status}`}>
                    {group.status === 'approved' ? 'Member' : 'Pending Approval'}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p>You haven't joined any study groups yet.</p>
          )}
          <Link to="/groups" className="btn-primary" style={{ display: 'inline-block', marginTop: '1rem' }}>
            Browse All Groups
          </Link>
        </div>

        <div className="section">
          <h2>Upcoming Sessions</h2>
          {upcomingSessions.length > 0 ? (
            <div className="sessions-list">
              {upcomingSessions.map(session => (
                <div key={session.id} className="session-card">
                  <h3>{session.title}</h3>
                  <p><strong>Group:</strong> {session.group_name}</p>
                  <p><strong>When:</strong> {new Date(session.session_date).toLocaleString()}</p>
                  <p><strong>Where:</strong> {session.location}</p>
                </div>
              ))}
            </div>
          ) : (
            <p>No upcoming study sessions.</p>
          )}
        </div>

        <div className="section">
          <h2>Recommended Groups</h2>
          {recommendedGroups.length > 0 ? (
            <div className="groups-list">
              {recommendedGroups.map(group => (
                <div key={group.id} className="group-card">
                  <h3>{group.name}</h3>
                  <p>{group.course_name} ({group.course_code})</p>
                  <p>{group.member_count}/{group.max_capacity} members</p>
                  <p>Meeting: {group.meeting_schedule}</p>
                  <button 
                    className="btn-primary" 
                    onClick={() => joinGroup(group.id)}
                    style={{ marginTop: '0.5rem' }}
                  >
                    Join Group
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p>No recommendations available.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;