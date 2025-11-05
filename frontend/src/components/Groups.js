import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

const Groups = ({ user }) => {
  const [groups, setGroups] = useState([]);
  const [filteredGroups, setFilteredGroups] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    department: '',
    is_public: ''
  });
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: '',
    course_name: '',
    course_code: '',
    description: '',
    max_capacity: 5,
    is_public: true,
    meeting_schedule: '',
    meeting_location: ''
  });

  useEffect(() => {
    fetchGroups();
  }, []);

  useEffect(() => {
    filterGroups();
  }, [groups, searchTerm, filters]);

  const fetchGroups = async () => {
    try {
      const response = await fetch('/api/groups', {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`
        }
      });
      const data = await response.json();
      setGroups(data.groups || []);
    } catch (error) {
      console.error('Error fetching groups:', error);
    }
  };

  const filterGroups = () => {
    let filtered = groups;

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(group =>
        group.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        group.course_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        group.course_code.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Department filter
    if (filters.department) {
      filtered = filtered.filter(group => group.department === filters.department);
    }

    // Public/Private filter
    if (filters.is_public !== '') {
      filtered = filtered.filter(group => group.is_public === (filters.is_public === 'true'));
    }

    setFilteredGroups(filtered);
  };

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch('/api/groups', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(createForm)
      });

      const data = await response.json();

      if (response.ok) {
        alert('Group created successfully!');
        setShowCreateForm(false);
        setCreateForm({
          name: '',
          course_name: '',
          course_code: '',
          description: '',
          max_capacity: 5,
          is_public: true,
          meeting_schedule: '',
          meeting_location: ''
        });
        fetchGroups(); // Refresh the list
      } else {
        alert(data.error || 'Error creating group');
      }
    } catch (error) {
      alert('Error creating group');
    }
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
        fetchGroups(); // Refresh the list
      } else {
        alert(data.error);
      }
    } catch (error) {
      alert('Error joining group');
    }
  };

  return (
    <div className="main-content">
      <div className="groups-header">
        <h1>Study Groups</h1>
        <button 
          className="btn-primary"
          onClick={() => setShowCreateForm(true)}
        >
          Create New Group
        </button>
      </div>

      {/* Search and Filters */}
      <div className="search-filter">
        <input
          type="text"
          placeholder="Search groups, courses..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{ flex: 1 }}
        />
        <select
          value={filters.department}
          onChange={(e) => setFilters({ ...filters, department: e.target.value })}
        >
          <option value="">All Departments</option>
          <option value="Computer Science">Computer Science</option>
          <option value="Mathematics">Mathematics</option>
          <option value="Physics">Physics</option>
          <option value="Biology">Biology</option>
          <option value="Chemistry">Chemistry</option>
        </select>
        <select
          value={filters.is_public}
          onChange={(e) => setFilters({ ...filters, is_public: e.target.value })}
        >
          <option value="">All Types</option>
          <option value="true">Public</option>
          <option value="false">Private</option>
        </select>
      </div>

      {/* Create Group Form */}
      {showCreateForm && (
        <div style={{
          background: 'white',
          padding: '2rem',
          borderRadius: '10px',
          marginBottom: '2rem',
          boxShadow: '0 5px 15px rgba(0,0,0,0.1)'
        }}>
          <h2>Create New Study Group</h2>
          <form onSubmit={handleCreateGroup}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label>Group Name</label>
                <input
                  type="text"
                  value={createForm.name}
                  onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Course Name</label>
                <input
                  type="text"
                  value={createForm.course_name}
                  onChange={(e) => setCreateForm({ ...createForm, course_name: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Course Code</label>
                <input
                  type="text"
                  value={createForm.course_code}
                  onChange={(e) => setCreateForm({ ...createForm, course_code: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Max Capacity</label>
                <input
                  type="number"
                  min="3"
                  max="10"
                  value={createForm.max_capacity}
                  onChange={(e) => setCreateForm({ ...createForm, max_capacity: parseInt(e.target.value) })}
                  required
                />
              </div>
            </div>
            
            <div className="form-group">
              <label>Description</label>
              <textarea
                value={createForm.description}
                onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                rows="3"
                style={{ width: '100%', padding: '0.75rem', border: '1px solid #ddd', borderRadius: '5px' }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label>Meeting Schedule</label>
                <input
                  type="text"
                  value={createForm.meeting_schedule}
                  onChange={(e) => setCreateForm({ ...createForm, meeting_schedule: e.target.value })}
                  placeholder="e.g., Monday 2-4 PM"
                />
              </div>
              <div className="form-group">
                <label>Meeting Location</label>
                <input
                  type="text"
                  value={createForm.meeting_location}
                  onChange={(e) => setCreateForm({ ...createForm, meeting_location: e.target.value })}
                  placeholder="e.g., Library Room 201"
                />
              </div>
            </div>

            <div className="form-group">
              <label>
                <input
                  type="checkbox"
                  checked={createForm.is_public}
                  onChange={(e) => setCreateForm({ ...createForm, is_public: e.target.checked })}
                />
                Public Group (Anyone can join)
              </label>
            </div>

            <div style={{ display: 'flex', gap: '1rem' }}>
              <button type="submit" className="btn-primary">Create Group</button>
              <button 
                type="button" 
                className="btn-secondary"
                onClick={() => setShowCreateForm(false)}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Groups List */}
      <div className="groups-grid">
        {filteredGroups.map(group => (
          <div key={group.id} className="group-item">
            <h3>{group.name}</h3>
            <div className="group-meta">
              <p><strong>Course:</strong> {group.course_name} ({group.course_code})</p>
              <p><strong>Creator:</strong> {group.creator_name}</p>
              <p><strong>Members:</strong> {group.member_count}/{group.max_capacity}</p>
              <p><strong>Schedule:</strong> {group.meeting_schedule}</p>
              <p><strong>Location:</strong> {group.meeting_location}</p>
              <p><strong>Type:</strong> {group.is_public ? 'Public' : 'Private'}</p>
            </div>
            <div className="group-actions">
              <button 
                className="btn-primary"
                onClick={() => joinGroup(group.id)}
                disabled={group.member_count >= group.max_capacity}
              >
                {group.is_public ? 'Join Group' : 'Request to Join'}
              </button>
              <Link to={`/groups/${group.id}`} className="btn-secondary">
                View Details
              </Link>
            </div>
            {group.member_count >= group.max_capacity && (
              <p style={{ color: 'red', marginTop: '0.5rem' }}>Group is full</p>
            )}
          </div>
        ))}
      </div>

      {filteredGroups.length === 0 && (
        <p style={{ textAlign: 'center', color: '#666', marginTop: '2rem' }}>
          No groups found matching your criteria.
        </p>
      )}
    </div>
  );
};

export default Groups;