import React, { useState, useEffect, useRef } from 'react';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import './App.css';

const API_BASE_URL = window.location.origin + '/api';
const WS_URL = window.location.origin + '/ws-draft';

const POSITION_COORDINATES = {
  'GK': { x: 50, y: 90 },
  'LWB': { x: 10, y: 62 },
  'LB': { x: 15, y: 72 },
  'CB': { x: 50, y: 72 },
  'LCB': { x: 35, y: 72 },
  'RCB': { x: 65, y: 72 },
  'CB1-3': { x: 25, y: 72 },
  'CB2-3': { x: 50, y: 72 },
  'CB3-3': { x: 75, y: 72 },
  'CB1-4': { x: 38, y: 72 },
  'CB2-4': { x: 62, y: 72 },
  'RB': { x: 85, y: 72 },
  'RWB': { x: 90, y: 62 },
  'CDM': { x: 50, y: 58 },
  'LDM': { x: 38, y: 58 },
  'RDM': { x: 62, y: 58 },
  'CM': { x: 50, y: 48 },
  'LCM': { x: 30, y: 48 },
  'RCM': { x: 70, y: 48 },
  'LCM-3': { x: 28, y: 48 },
  'CM-3': { x: 50, y: 48 },
  'RCM-3': { x: 72, y: 48 },
  'CM1-2': { x: 38, y: 48 },
  'CM2-2': { x: 62, y: 48 },
  'LM': { x: 12, y: 45 },
  'RM': { x: 88, y: 45 },
  'CAM': { x: 50, y: 34 },
  'LCAM': { x: 32, y: 34 },
  'RCAM': { x: 68, y: 34 },
  'LW': { x: 18, y: 20 },
  'RW': { x: 82, y: 20 },
  'LF': { x: 32, y: 24 },
  'RF': { x: 68, y: 24 },
  'CF': { x: 50, y: 26 },
  'ST': { x: 50, y: 14 },
  'LST': { x: 35, y: 14 },
  'RST': { x: 65, y: 14 }
};

const POSITION_LABELS = {
  'GK': 'GK', 'LWB': 'LWB', 'LB': 'LB', 'CB': 'CB', 'LCB': 'CB', 'RCB': 'CB',
  'CB1-3': 'CB', 'CB2-3': 'CB', 'CB3-3': 'CB', 'CB1-4': 'CB', 'CB2-4': 'CB',
  'RB': 'RB', 'RWB': 'RWB', 'CDM': 'CDM', 'LDM': 'CDM', 'RDM': 'CDM',
  'CM': 'CM', 'LCM': 'CM', 'RCM': 'CM', 'LCM-3': 'CM', 'CM-3': 'CM',
  'RCM-3': 'CM', 'CM1-2': 'CM', 'CM2-2': 'CM', 'LM': 'LM', 'RM': 'RM',
  'CAM': 'CAM', 'LCAM': 'CAM', 'RCAM': 'CAM', 'LW': 'LW', 'RW': 'RW',
  'LF': 'CF', 'RF': 'CF', 'CF': 'CF', 'ST': 'ST', 'LST': 'ST', 'RST': 'ST'
};

const FORMATION_SCHEMAS = {
  '3-1-4-2': ['GK', 'CB1-3', 'CB2-3', 'CB3-3', 'CDM', 'LM', 'LCM-3', 'RCM-3', 'RM', 'LST', 'RST'],
  '3-4-1-2': ['GK', 'CB1-3', 'CB2-3', 'CB3-3', 'LM', 'CM1-2', 'CM2-2', 'RM', 'CAM', 'LST', 'RST'],
  '3-4-2-1': ['GK', 'CB1-3', 'CB2-3', 'CB3-3', 'LM', 'CM1-2', 'CM2-2', 'RM', 'LF', 'RF', 'ST'],
  '3-4-3': ['GK', 'CB1-3', 'CB2-3', 'CB3-3', 'LM', 'CM1-2', 'CM2-2', 'RM', 'LW', 'RW', 'ST'],
  '3-5-2': ['GK', 'CB1-3', 'CB2-3', 'CB3-3', 'LDM', 'RDM', 'LM', 'RM', 'CAM', 'LST', 'RST'],
  '4-1-2-1-2': ['GK', 'LB', 'CB1-4', 'CB2-4', 'RB', 'CDM', 'LCM-3', 'RCM-3', 'CAM', 'LST', 'RST'],
  '4-1-2-1-2 (2)': ['GK', 'LB', 'CB1-4', 'CB2-4', 'RB', 'CDM', 'LM', 'RM', 'CAM', 'LST', 'RST'],
  '4-1-3-2': ['GK', 'LB', 'CB1-4', 'CB2-4', 'RB', 'CDM', 'LM', 'CM', 'RM', 'LST', 'RST'],
  '4-1-4-1': ['GK', 'LB', 'CB1-4', 'CB2-4', 'RB', 'CDM', 'LM', 'CM1-2', 'CM2-2', 'RM', 'ST'],
  '4-2-1-3': ['GK', 'LB', 'CB1-4', 'CB2-4', 'RB', 'LDM', 'RDM', 'CAM', 'LW', 'RW', 'ST'],
  '4-2-2-2': ['GK', 'LB', 'CB1-4', 'CB2-4', 'RB', 'LDM', 'RDM', 'LCAM', 'RCAM', 'LST', 'RST'],
  '4-2-3-1': ['GK', 'LB', 'CB1-4', 'CB2-4', 'RB', 'LDM', 'RDM', 'LCAM', 'CAM', 'RCAM', 'ST'],
  '4-2-3-1 (2)': ['GK', 'LB', 'CB1-4', 'CB2-4', 'RB', 'LDM', 'RDM', 'LM', 'RM', 'CAM', 'ST'],
  '4-2-4': ['GK', 'LB', 'CB1-4', 'CB2-4', 'RB', 'CM1-2', 'CM2-2', 'LW', 'RW', 'LST', 'RST'],
  '4-3-1-2': ['GK', 'LB', 'CB1-4', 'CB2-4', 'RB', 'LCM-3', 'CM-3', 'RCM-3', 'CAM', 'LST', 'RST'],
  '4-3-2-1': ['GK', 'LB', 'CB1-4', 'CB2-4', 'RB', 'LCM-3', 'CM-3', 'RCM-3', 'LF', 'RF', 'ST'],
  '4-3-3': ['GK', 'LB', 'CB1-4', 'CB2-4', 'RB', 'LCM-3', 'CM-3', 'RCM-3', 'LW', 'RW', 'ST'],
  '4-3-3 (2)': ['GK', 'LB', 'CB1-4', 'CB2-4', 'RB', 'CDM', 'LCM-3', 'RCM-3', 'LW', 'RW', 'ST'],
  '4-3-3 (3)': ['GK', 'LB', 'CB1-4', 'CB2-4', 'RB', 'LDM', 'RDM', 'CM', 'LW', 'RW', 'ST'],
  '4-3-3 (4)': ['GK', 'LB', 'CB1-4', 'CB2-4', 'RB', 'LCM-3', 'RCM-3', 'CAM', 'LW', 'RW', 'ST'],
  '4-4-1-1 (2)': ['GK', 'LB', 'CB1-4', 'CB2-4', 'RB', 'LM', 'CM1-2', 'CM2-2', 'RM', 'CF', 'ST'],
  '4-4-2': ['GK', 'LB', 'CB1-4', 'CB2-4', 'RB', 'LM', 'CM1-2', 'CM2-2', 'RM', 'LST', 'RST'],
  '4-4-2 (2)': ['GK', 'LB', 'CB1-4', 'CB2-4', 'RB', 'LDM', 'RDM', 'LM', 'RM', 'LST', 'RST'],
  '4-5-1': ['GK', 'LB', 'CB1-4', 'CB2-4', 'RB', 'CM', 'LM', 'RM', 'LCAM', 'RCAM', 'ST'],
  '4-5-1 (2)': ['GK', 'LB', 'CB1-4', 'CB2-4', 'RB', 'LM', 'LCM-3', 'CM-3', 'RCM-3', 'RM', 'ST'],
  '5-2-1-2': ['GK', 'LB', 'CB1-3', 'CB2-3', 'CB3-3', 'RB', 'CM1-2', 'CM2-2', 'CAM', 'LST', 'RST'],
  '5-2-3': ['GK', 'LB', 'CB1-3', 'CB2-3', 'CB3-3', 'RB', 'CM1-2', 'CM2-2', 'LW', 'RW', 'ST'],
  '5-3-2': ['GK', 'LB', 'CB1-3', 'CB2-3', 'CB3-3', 'RB', 'LCM-3', 'CM-3', 'RCM-3', 'LST', 'RST'],
  '5-4-1': ['GK', 'LB', 'CB1-3', 'CB2-3', 'CB3-3', 'RB', 'LM', 'CM1-2', 'CM2-2', 'RM', 'ST']
};

const FORMATIONS = {};
Object.keys(FORMATION_SCHEMAS).forEach(name => {
  FORMATIONS[name] = FORMATION_SCHEMAS[name].map(key => {
    const coords = POSITION_COORDINATES[key];
    const label = POSITION_LABELS[key];
    return {
      id: key,
      label: label,
      x: coords.x,
      y: coords.y
    };
  });
});

// Check if player position is compatible with a formation slot
const isPositionCompatible = (slotLabel, playerPos) => {
  if (slotLabel.startsWith('SUB')) return true;
  if (slotLabel === playerPos) return true;
  
  if (slotLabel === 'ST' && playerPos === 'CF') return true;
  if (slotLabel === 'LW' && (playerPos === 'LM' || playerPos === 'LF')) return true;
  if (slotLabel === 'RW' && (playerPos === 'RM' || playerPos === 'RF')) return true;
  if (slotLabel === 'CM' && (playerPos === 'CAM' || playerPos === 'CDM')) return true;
  if (slotLabel === 'CAM' && playerPos === 'CM') return true;
  if (slotLabel === 'LM' && (playerPos === 'LW' || playerPos === 'LB')) return true;
  if (slotLabel === 'RM' && (playerPos === 'RW' || playerPos === 'RB')) return true;
  return false;
};

function App() {
  // Connection states
  const [wsConnected, setWsConnected] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Draft session & Player states
  const [session, setSession] = useState({
    status: 'LOBBY',
    participants: [],
    draftOrder: [],
    currentTurnIndex: 0,
    currentPickNumber: 1,
    currentRound: 1,
    totalRounds: 11,
    picks: [],
    teams: {}
  });
  const [allPlayers, setAllPlayers] = useState([]);
  const [availablePlayers, setAvailablePlayers] = useState([]);

  // Local identity & Forms
  const [nameInput, setNameInput] = useState('');
  const [currentUser, setCurrentUser] = useState(localStorage.getItem('draft_user') || '');

  // Pitch settings
  const [selectedFormation, setSelectedFormation] = useState(localStorage.getItem('draft_formation') || '4-3-3');
  const [activeSlot, setActiveSlot] = useState(null); // structure: { id, label, x, y }
  const [selectedPlayer, setSelectedPlayer] = useState(null); // Preview selection

  const handleSelectSlot = (slot) => {
    setActiveSlot(slot);
    setSelectedPlayer(null); // Reset preview on slot change
  };

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [filterPosition, setFilterPosition] = useState('ALL');

  // Ref for the STOMP Client
  const stompClientRef = useRef(null);

  const handleSelectCurrentUser = (username) => {
    setCurrentUser(username);
    if (username) {
      localStorage.setItem('draft_user', username);
    } else {
      localStorage.removeItem('draft_user');
    }
    handleSelectSlot(null); // Reset selected slot
  };

  const handleSelectFormation = (format) => {
    setSelectedFormation(format);
    localStorage.setItem('draft_formation', format);
    handleSelectSlot(null); // Reset active slot when formation changes
  };

  // Fetch initial REST data
  const fetchData = async () => {
    try {
      const sessionRes = await fetch(`${API_BASE_URL}/draft/session`);
      if (sessionRes.ok) {
        const sessionData = await sessionRes.json();
        setSession(sessionData);
      }

      const playersRes = await fetch(`${API_BASE_URL}/players`);
      if (playersRes.ok) {
        const playersData = await playersRes.json();
        setAllPlayers(playersData);
      }

      const availableRes = await fetch(`${API_BASE_URL}/players/available`);
      if (availableRes.ok) {
        const availableData = await availableRes.json();
        setAvailablePlayers(availableData);
      }
    } catch (err) {
      console.error("Error fetching data:", err);
      setErrorMsg("Failed to connect to backend server. Make sure it's running.");
    }
  };

  // Connect to WebSockets
  useEffect(() => {
    fetchData();

    const stompClient = new Client({
      webSocketFactory: () => new SockJS(WS_URL),
      reconnectDelay: 5000,
      onConnect: () => {
        setWsConnected(true);
        setErrorMsg('');
        
        stompClient.subscribe('/topic/draft', (message) => {
          if (message.body) {
            const updatedSession = JSON.parse(message.body);
            setSession(updatedSession);
            
            // Refresh available players from database catalog
            fetch(`${API_BASE_URL}/players/available`)
              .then(res => res.json())
              .then(data => setAvailablePlayers(data))
              .catch(err => console.error("Error updating available players:", err));
          }
        });
      },
      onDisconnect: () => {
        setWsConnected(false);
      },
      onStompError: (frame) => {
        console.error('Broker error: ' + frame.headers['message']);
        setErrorMsg('WebSocket connection error.');
      }
    });

    stompClient.activate();
    stompClientRef.current = stompClient;

    return () => {
      if (stompClientRef.current) {
        stompClientRef.current.deactivate();
      }
    };
  }, []);

  // Action handlers
  const handleJoinLobby = async (e) => {
    e.preventDefault();
    if (!nameInput.trim()) return;

    try {
      const res = await fetch(`${API_BASE_URL}/draft/participants?name=${encodeURIComponent(nameInput.trim())}`, {
        method: 'POST'
      });
      if (res.ok) {
        handleSelectCurrentUser(nameInput.trim());
        setNameInput('');
        fetchData();
      } else {
        const msg = await res.text();
        setErrorMsg(msg);
      }
    } catch (err) {
      setErrorMsg("Failed to register participant.");
    }
  };

  const handleStartDraft = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/draft/start`, { method: 'POST' });
      if (!res.ok) {
        const msg = await res.text();
        setErrorMsg(msg);
      }
    } catch (err) {
      setErrorMsg("Failed to start draft.");
    }
  };

  const handleResetDraft = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/draft/reset`, { method: 'POST' });
      if (res.ok) {
        handleSelectCurrentUser('');
        handleSelectSlot(null);
        setErrorMsg('');
      } else {
        const msg = await res.text();
        setErrorMsg(msg);
      }
    } catch (err) {
      setErrorMsg("Failed to reset draft.");
    }
  };

  const handleDraftPlayer = async (playerId) => {
    if (!currentUser) {
      setErrorMsg("Please identify yourself or select a participant to draft.");
      return;
    }
    if (!activeSlot) {
      setErrorMsg("Please select an empty position on the pitch first!");
      return;
    }

    try {
      const res = await fetch(`${API_BASE_URL}/draft/pick?participantId=${encodeURIComponent(currentUser)}&playerId=${encodeURIComponent(playerId)}&slotPosition=${encodeURIComponent(activeSlot.id)}`, {
        method: 'POST'
      });
      if (res.ok) {
        handleSelectSlot(null); // Clear selected slot after successful pick
        setErrorMsg('');
      } else {
        const msg = await res.text();
        setErrorMsg(msg);
      }
    } catch (err) {
      setErrorMsg("Failed to draft player.");
    }
  };

  // Helper selectors
  const activeDrafter = session.draftOrder[session.currentTurnIndex] || null;
  const isMyTurn = activeDrafter && currentUser && activeDrafter.toLowerCase() === currentUser.toLowerCase();

  // Map of slot ID -> Player object for the current participant
  const squadMap = {};
  session.picks.forEach(pick => {
    if (currentUser && pick.participantId.toLowerCase() === currentUser.toLowerCase()) {
      squadMap[pick.slotPosition] = pick.player;
    }
  });

  const mySquad = Object.values(squadMap);
  const squadAvgRating = mySquad.length > 0
    ? Math.round(mySquad.reduce((acc, p) => acc + p.rating, 0) / mySquad.length)
    : 0;

  // Filter available players based on search query AND selected active slot compatibility
  const filteredPlayers = availablePlayers.filter(player => {
    // 1. Filter by position compatibility if a slot is active
    if (activeSlot) {
      const isCompatible = isPositionCompatible(activeSlot.label, player.position);
      if (!isCompatible) return false;
    } else if (filterPosition !== 'ALL') {
      // Otherwise fallback to position dropdown filter
      if (player.position !== filterPosition) return false;
    }

    // 2. Filter by search query
    const matchesSearch = player.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          player.club.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          player.nationality.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch;
  }).sort((a, b) => b.rating - a.rating);

  // Determine FUT card color based on rating
  const getQualityClass = (rating) => {
    if (rating >= 88) return 'quality-gold';
    if (rating >= 84) return 'quality-silver';
    return 'quality-bronze';
  };

  return (
    <div className="app-container">
      {/* Top Header */}
      <header className="app-header">
        <div className="brand">
          <h1>🏆 FANTASY DRAFT</h1>
          <span className={`badge ${session.status.toLowerCase()}`}>
            {session.status}
          </span>
          <span className={`badge ${wsConnected ? 'completed' : 'danger'}`}>
            {wsConnected ? '🟢 Live Sync' : '🔴 Offline'}
          </span>
        </div>

        {session.participants.length > 0 && (
          <div className="user-identity">
            {currentUser ? (
              <span>Playing as: <strong>{currentUser}</strong></span>
            ) : (
              <span style={{ color: 'var(--accent)' }}>Select your profile:</span>
            )}
            <select 
              value={currentUser} 
              onChange={(e) => handleSelectCurrentUser(e.target.value)}
            >
              <option value="">Select Profile</option>
              {session.participants.map(p => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>
        )}
      </header>

      {errorMsg && (
        <div style={{ background: 'rgba(239, 68, 68, 0.2)', color: '#f87171', border: '1px solid #ef4444', padding: '1rem', borderRadius: '8px' }}>
          ⚠️ {errorMsg}
        </div>
      )}

      {/* Main views based on draft status */}
      {session.status === 'LOBBY' ? (
        <div className="panel lobby-card">
          <div className="panel-title">Draft Setup Lobby</div>
          
          <form className="lobby-form" onSubmit={handleJoinLobby}>
            <div className="input-group">
              <label htmlFor="name-input">Join as Participant</label>
              <input 
                id="name-input"
                type="text" 
                placeholder="Enter your name" 
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                disabled={session.participants.length >= 5}
              />
            </div>
            <button className="btn" type="submit" disabled={session.participants.length >= 5 || !nameInput.trim()}>
              Join Lobby
            </button>
          </form>

          <div>
            <h3>Participants ({session.participants.length}/5)</h3>
            <div className="participant-list">
              {session.participants.map((p, index) => (
                <div key={p} className="participant-item">
                  <span>{index + 1}. {p} {p === currentUser ? " (You)" : ""}</span>
                </div>
              ))}
              {session.participants.length === 0 && (
                <div style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>No participants joined yet.</div>
              )}
            </div>
          </div>

          <button 
            className="btn btn-secondary" 
            onClick={handleStartDraft} 
            disabled={session.participants.length < 2}
            style={{ marginTop: '1rem' }}
          >
            🏁 Start Draft (Need min. 2 players)
          </button>
        </div>
      ) : (
        <div className="dashboard-grid">
          {/* Left Column: Snake Draft Board & Activity */}
          <div className="panel">
            <div className="panel-title">Draft Sequence</div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Round {session.currentRound} / {session.totalRounds} • Pick {session.currentPickNumber}
            </div>
            
            <div className="draft-order-list" style={{ maxHeight: '250px' }}>
              {session.draftOrder.map((participant, index) => {
                const isActive = activeDrafter === participant;
                const isUser = currentUser && participant.toLowerCase() === currentUser.toLowerCase();
                return (
                  <div 
                    key={`${participant}-${index}`} 
                    className={`order-item ${isActive ? (isUser ? 'active active-user' : 'active') : ''}`}
                  >
                    <span className="order-index">#{index + 1}</span>
                    <span className="order-name">
                      {participant} {isUser ? "(You)" : ""}
                    </span>
                    {isActive && (
                      <span className="order-status" style={{ color: isUser ? 'var(--accent)' : 'var(--primary)' }}>
                        ON CLOCK
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="panel-title" style={{ marginTop: '1rem' }}>Draft Activity</div>
            <div className="picks-timeline" style={{ flex: 1 }}>
              {session.picks.slice().reverse().map(pick => (
                <div key={pick.pickNumber} className="pick-timeline-item">
                  <span className="pick-timeline-num">Pick #{pick.pickNumber}</span>
                  <span className="pick-timeline-user">{pick.participantId}</span>
                  <span className="pick-timeline-player">
                    <strong>{pick.player.name}</strong> ({pick.slotPosition})
                  </span>
                </div>
              ))}
              {session.picks.length === 0 && (
                <div style={{ color: 'var(--text-muted)', fontStyle: 'italic', fontSize: '0.8rem', textAlign: 'center', padding: '1rem' }}>
                  No picks recorded yet.
                </div>
              )}
            </div>

            <div style={{ marginTop: '1rem' }}>
              <button className="btn btn-secondary btn-danger" onClick={handleResetDraft} style={{ width: '100%' }}>
                Reset Draft Session
              </button>
            </div>
          </div>

          {/* Center Column: Interactive Football Pitch */}
          <div className="panel" style={{ flex: 2 }}>
            <div className="pitch-container">
              <div className="pitch-header">
                <h2>Tactical Squad Pitch</h2>
                {currentUser && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <label htmlFor="formation-select" style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 600 }}>Formation:</label>
                    <select 
                      id="formation-select"
                      value={selectedFormation} 
                      onChange={(e) => handleSelectFormation(e.target.value)}
                    >
                      {Object.keys(FORMATIONS).map(name => (
                        <option key={name} value={name}>{name}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {!currentUser ? (
                <div style={{ color: 'var(--text-muted)', fontStyle: 'italic', textAlign: 'center', margin: '4rem 0' }}>
                  Please select your participant profile at the top to display your squad pitch.
                </div>
              ) : (
                <>
                  <div className="squad-summary" style={{ width: '100%' }}>
                    <div className="squad-stat">
                      <span className="squad-stat-val">{mySquad.length} / 15</span>
                      <span className="squad-stat-lbl">Players Selected</span>
                    </div>
                    <div className="squad-stat">
                      <span className="squad-stat-val">{squadAvgRating}</span>
                      <span className="squad-stat-lbl">Squad Average Rating</span>
                    </div>
                  </div>

                  {/* The visual pitch */}
                  <div className="football-pitch">
                    {/* Pitch lines */}
                    <div className="pitch-line halfway"></div>
                    <div className="pitch-line center-circle"></div>
                    <div className="pitch-line penalty-top"></div>
                    <div className="pitch-line penalty-bottom"></div>

                    {/* Render position nodes based on selected formation */}
                    {FORMATIONS[selectedFormation].map((slot) => {
                      const draftedPlayer = squadMap[slot.id];
                      const isActive = activeSlot && activeSlot.id === slot.id;
                      const isPreview = !draftedPlayer && isActive && selectedPlayer;
                      const player = draftedPlayer || (isPreview ? selectedPlayer : null);
                      
                      return (
                        <div 
                          key={slot.id} 
                          className={`pitch-slot ${isActive ? 'active' : ''}`}
                          style={{ left: `${slot.x}%`, top: `${slot.y}%` }}
                        >
                          {player ? (
                            /* Occupied Slot: Miniature FUT Card */
                            <div 
                              className={`slot-player-card ${getQualityClass(player.rating)} ${isPreview ? 'preview' : ''}`}
                              onClick={() => handleSelectSlot(slot)}
                              style={{ 
                                display: 'flex', 
                                flexDirection: 'column', 
                                alignItems: 'center', 
                                justifyContent: 'center',
                                opacity: isPreview ? 0.75 : 1,
                                border: isPreview ? '2px dashed #22c55e' : undefined,
                                boxShadow: isPreview ? '0 0 12px rgba(34,197,94,0.5)' : undefined
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
                                <span className="slot-player-rating" style={{ fontSize: '0.75rem', fontWeight: 800 }}>{player.rating}</span>
                                {player.imageUrl && (
                                  <img 
                                    src={player.imageUrl} 
                                    alt={player.name} 
                                    referrerPolicy="no-referrer"
                                    style={{ width: '18px', height: '18px', borderRadius: '50%', objectFit: 'cover', background: 'rgba(255,255,255,0.1)' }}
                                  />
                                )}
                              </div>
                              <span className="slot-player-name">{player.name.split(' ').pop()}</span>
                              <span className="slot-player-pos">{player.position}</span>
                              {isPreview && (
                                <span style={{ fontSize: '0.45rem', fontWeight: 700, color: '#4ade80', marginTop: '2px', background: 'rgba(0,0,0,0.4)', padding: '1px 3px', borderRadius: '3px' }}>PREVIEW</span>
                              )}
                            </div>
                          ) : (
                            /* Empty Slot: Clickable dotted node */
                            <div 
                              className="slot-circle"
                              onClick={() => handleSelectSlot(slot)}
                              style={{ cursor: 'pointer' }}
                            >
                              <span>+</span>
                            </div>
                          )}
                          <span className="slot-label">{slot.id}</span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Bench / Substitutes Row */}
                  <div className="bench-section" style={{ marginTop: '1.5rem', background: 'rgba(255,255,255,0.02)', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border)' }}>
                    <h3 style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.75rem', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 700 }}>Substitutes (Bench)</h3>
                    <div style={{ display: 'flex', justifyContent: 'space-around', gap: '0.5rem' }}>
                      {['SUB1', 'SUB2', 'SUB3', 'SUB4'].map(subId => {
                        const draftedPlayer = squadMap[subId];
                        const isActive = activeSlot && activeSlot.id === subId;
                        const isPreview = !draftedPlayer && isActive && selectedPlayer;
                        const player = draftedPlayer || (isPreview ? selectedPlayer : null);
                        
                        return (
                          <div 
                            key={subId} 
                            className={`bench-slot ${isActive ? 'active' : ''}`}
                            style={{ 
                              width: '70px', 
                              height: '90px', 
                              position: 'relative',
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center'
                            }}
                          >
                            {player ? (
                              <div 
                                className={`slot-player-card ${getQualityClass(player.rating)} ${isPreview ? 'preview' : ''}`}
                                onClick={() => handleSelectSlot({ id: subId, label: 'SUB' })}
                                style={{ 
                                  width: '100%',
                                  height: '100%',
                                  display: 'flex', 
                                  flexDirection: 'column', 
                                  alignItems: 'center', 
                                  justifyContent: 'center',
                                  opacity: isPreview ? 0.75 : 1,
                                  border: isPreview ? '2px dashed #22c55e' : undefined,
                                  boxShadow: isPreview ? '0 0 12px rgba(34,197,94,0.5)' : undefined
                                }}
                              >
                                <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
                                  <span className="slot-player-rating" style={{ fontSize: '0.65rem', fontWeight: 800 }}>{player.rating}</span>
                                  {player.imageUrl && (
                                    <img 
                                      src={player.imageUrl} 
                                      alt={player.name} 
                                      referrerPolicy="no-referrer"
                                      style={{ width: '16px', height: '16px', borderRadius: '50%', objectFit: 'cover', background: 'rgba(255,255,255,0.1)' }}
                                    />
                                  )}
                                </div>
                                <span className="slot-player-name" style={{ fontSize: '0.6rem', marginTop: '2px', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap', width: '100%', textAlign: 'center' }}>
                                  {player.name.split(' ').pop()}
                                </span>
                                <span className="slot-player-pos" style={{ fontSize: '0.5rem', opacity: 0.8 }}>{player.position}</span>
                              </div>
                            ) : (
                              <div 
                                className="slot-circle"
                                onClick={() => handleSelectSlot({ id: subId, label: 'SUB' })}
                                style={{ 
                                  width: '42px', 
                                  height: '42px', 
                                  borderRadius: '50%', 
                                  border: isActive ? '2px solid var(--accent)' : '2px dashed var(--border)',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  cursor: 'pointer',
                                  background: isActive ? 'rgba(245, 158, 11, 0.1)' : 'rgba(255,255,255,0.02)'
                                }}
                              >
                                <span style={{ fontSize: '1.2rem', color: 'var(--text-muted)' }}>+</span>
                              </div>
                            )}
                            <span style={{ fontSize: '0.6rem', color: 'var(--text-muted)', marginTop: '4px', fontWeight: 600 }}>{subId}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Right Column: Player Pool (contextual selection) */}
          <div className="panel" style={{ width: '340px' }}>
            <div className="panel-title">
              Available Players
              {isMyTurn && (
                <span style={{ color: 'var(--accent)', fontSize: '0.9rem', animation: 'pulse 1.5s infinite' }}>
                  ⭐ Your Turn
                </span>
              )}
            </div>

            {/* Display status instructions */}
            {activeSlot ? (
              <div style={{ background: 'rgba(59, 130, 246, 0.1)', border: '1px solid var(--primary)', padding: '0.75rem', borderRadius: '8px', fontSize: '0.85rem', color: '#93c5fd' }}>
                🔍 Showing available players compatible with <strong>{activeSlot.id} ({activeSlot.label})</strong>.
                <button 
                  className="btn btn-secondary" 
                  onClick={() => handleSelectSlot(null)}
                  style={{ marginTop: '0.5rem', width: '100%', padding: '0.25rem' }}
                >
                  Clear position filter
                </button>
              </div>
            ) : isMyTurn ? (
              <div style={{ background: 'rgba(245, 158, 11, 0.1)', border: '1px dashed var(--accent)', padding: '1rem', borderRadius: '8px', fontSize: '0.85rem', color: 'var(--accent)', textAlign: 'center', lineHeight: '1.4' }}>
                👉 <strong>Click on any empty "+" slot</strong> on the football pitch to start selecting players for that position.
              </div>
            ) : (
              <div style={{ background: 'rgba(255,255,255,0.03)', padding: '0.75rem', borderRadius: '8px', fontSize: '0.85rem', color: 'var(--text-muted)', textAlign: 'center' }}>
                Waiting for {activeDrafter || "other participants"} to draft. You can click slots on your pitch to browse available players.
              </div>
            )}

            <div className="catalog-search-filters">
              <input 
                type="text" 
                placeholder="Search by name, club..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {!activeSlot && (
                <select value={filterPosition} onChange={(e) => setFilterPosition(e.target.value)}>
                  <option value="ALL">All Positions</option>
                  <option value="ST">ST</option>
                  <option value="LW">LW</option>
                  <option value="RW">RW</option>
                  <option value="CAM">CAM</option>
                  <option value="CM">CM</option>
                  <option value="CDM">CDM</option>
                  <option value="LB">LB</option>
                  <option value="RB">RB</option>
                  <option value="CB">CB</option>
                  <option value="GK">GK</option>
                </select>
              )}
            </div>

            <div className="player-catalog-scroll" style={{ flex: 1 }}>
              <div className="player-grid" style={{ gridTemplateColumns: '1fr' }}>
                {filteredPlayers.map(player => (
                  <div 
                    key={player.id} 
                    className="fifa-card-wrapper" 
                    style={{ height: 'auto', cursor: isMyTurn && activeSlot ? 'pointer' : 'default' }}
                    onClick={() => {
                      if (isMyTurn && activeSlot) {
                        setSelectedPlayer(player);
                      }
                    }}
                  >
                    <div 
                      className={`fifa-card ${getQualityClass(player.rating)}`}
                      style={{ 
                        height: '185px',
                        border: selectedPlayer?.id === player.id ? '2px solid #22c55e' : undefined,
                        boxShadow: selectedPlayer?.id === player.id ? '0 0 15px rgba(34,197,94,0.4)' : undefined
                      }}
                    >
                      <div className="fifa-card-content" style={{ padding: '0.5rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: '1.25rem', fontWeight: 800 }}>{player.rating}</span>
                          <span style={{ fontSize: '0.75rem', fontWeight: 700, background: 'rgba(0,0,0,0.1)', padding: '2px 6px', borderRadius: '4px' }}>{player.position}</span>
                          {player.imageUrl ? (
                            <img 
                              src={player.imageUrl} 
                              alt={player.name} 
                              referrerPolicy="no-referrer"
                              style={{ width: '38px', height: '38px', borderRadius: '50%', objectFit: 'cover', background: 'rgba(255,255,255,0.1)' }}
                            />
                          ) : (
                            <span style={{ fontSize: '1.5rem' }}>🏃</span>
                          )}
                        </div>
                        <h3 style={{ fontSize: '1rem', fontWeight: 800, marginTop: '0.35rem' }}>{player.name}</h3>
                        <div style={{ fontSize: '0.7rem', opacity: 0.85, marginTop: '1px' }}>
                          {player.club} • {player.nationality}
                        </div>
                        
                        {/* EAFC Card Attributes Grid */}
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2px 8px', fontSize: '0.65rem', marginTop: '0.35rem', opacity: 0.9, color: '#000000' }}>
                          {player.position === 'GK' ? (
                            <>
                              <div>DIV <strong>{player.pace}</strong></div>
                              <div>REF <strong>{player.dribbling}</strong></div>
                              <div>HAN <strong>{player.shooting}</strong></div>
                              <div>SPD <strong>{player.defending}</strong></div>
                              <div>KIC <strong>{player.passing}</strong></div>
                              <div>POS <strong>{player.physic}</strong></div>
                            </>
                          ) : (
                            <>
                              <div>PAC <strong>{player.pace}</strong></div>
                              <div>DRI <strong>{player.dribbling}</strong></div>
                              <div>SHO <strong>{player.shooting}</strong></div>
                              <div>DEF <strong>{player.defending}</strong></div>
                              <div>PAS <strong>{player.passing}</strong></div>
                              <div>PHY <strong>{player.physic}</strong></div>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
                {filteredPlayers.length === 0 && (
                  <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>
                    No matching eligible players found.
                  </div>
                )}
              </div>
            </div>

            {/* Universal Confirm Pick Banner */}
            {isMyTurn && activeSlot && selectedPlayer && (
              <div className="confirm-selection-bar" style={{
                background: 'rgba(34, 197, 94, 0.1)',
                border: '2px solid #22c55e',
                borderRadius: '8px',
                padding: '0.85rem',
                marginTop: '0.75rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.75rem',
                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
              }}>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>PREVIEW SELECTION</span>
                  <span style={{ fontSize: '0.95rem', fontWeight: 800, color: '#4ade80' }}>
                    {selectedPlayer.name} ({activeSlot.id})
                  </span>
                </div>
                <button 
                  className="btn btn-primary"
                  onClick={() => {
                    handleDraftPlayer(selectedPlayer.id);
                    setSelectedPlayer(null); // Clear preview after drafting
                  }}
                  style={{
                    background: '#22c55e',
                    border: 'none',
                    padding: '0.5rem 1.25rem',
                    fontSize: '0.85rem',
                    fontWeight: 700,
                    color: '#000000',
                    cursor: 'pointer'
                  }}
                >
                  Confirm Pick
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
