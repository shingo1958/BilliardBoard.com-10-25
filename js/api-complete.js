/* 8-Ball Challenge Ladder — Complete API Module */
(function(){
  'use strict';

  // ---- Remote API helpers (PHP endpoints) ----
  const API_BASE = '/api';
  
  // Token authentication removed - now using session-based authentication with cookies
  async function apiGet(path) {
    const r = await fetch(`${API_BASE}/${path}`, {
      method: 'GET',
      credentials: 'include', // Include session cookies
      headers: {
        'Content-Type': 'application/json'
      }
    });
    if (!r.ok) throw new Error('GET ' + path + ' ' + r.status);
    return r.json();
  }

  async function apiPost(path, body) {
    const url = `${API_BASE}/${path}`;
    
    const r = await fetch(url, {
      method: 'POST',
      credentials: 'include', // Include session cookies
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body || {})
    });
    
    if (!r.ok) {
      const errorText = await r.text();
      throw new Error('POST ' + path + ' ' + r.status + ': ' + errorText);
    }
    
    const responseData = await r.json();
    return responseData;
  }

  async function apiGet2(path, params = {}) {
    const qs = new URLSearchParams(params);
    const url = `${API_BASE}/${path}?${qs}`;
    const r = await fetch(url, {
      method: 'GET',
      credentials: 'include', // Include session cookies
      headers: {
        'Content-Type': 'application/json'
      }
    });
    if (!r.ok) throw new Error(`${path} ${r.status}`);
    return r.json();
  }

  async function apiPost2(path, body) {
    const url = `${API_BASE}/${path}`;
    const r = await fetch(url, { 
      method: 'POST', 
      credentials: 'include', // Include session cookies
      headers: {'Content-Type':'application/json'}, 
      body: JSON.stringify(body) 
    });
    if (!r.ok) throw new Error(`${path} ${r.status}`);
    return r.json();
  }

  // ---- Data fetching functions ----
  async function getAllPlayers() {
    try {
      console.log('Making API call to players.php?ladder=all...');
      const response = await Promise.race([
        apiGet('endpoints/players.php?ladder=all'),
        new Promise((_, reject) => setTimeout(() => reject(new Error('API timeout')), 10000))
      ]);
      
      const players = response.players || [];
      console.log(`API returned ${players.length} players`);
      
      // Convert array to object keyed by player ID
      const playersObj = {};
      players.forEach(player => {
        playersObj[player.id] = player;
      });
      
      return playersObj;
    } catch (error) {
      console.error('Error loading players from database:', error);
      console.log('Returning empty object for players');
      return {};
    }
  }

  async function getPlayersForLadder(ladderName) {
    try {
      const response = await apiGet(`endpoints/players.php?ladder=${encodeURIComponent(ladderName)}`);
      return response.players || [];
    } catch (error) {
      console.error('Error loading players for ladder:', error);
      return [];
    }
  }

  async function getAllActivePlayers() {
    try {
      console.log('Loading all active players...');
      const response = await Promise.race([
        apiGet('endpoints/players.php?ladder=all&status=active'),
        new Promise((_, reject) => setTimeout(() => reject(new Error('API timeout')), 10000))
      ]);
      
      const players = response.players || [];
      console.log(`Loaded ${players.length} active players`);
      return players;
    } catch (error) {
      console.error('Error loading active players:', error);
      console.log('Returning empty array for active players');
      return [];
    }
  }

  async function getAllLadders() {
    try {
      const response = await apiGet('endpoints/ladders.php');
      return response.ladders || [];
    } catch (error) {
      console.error('Error loading ladders:', error);
      return [];
    }
  }

  async function addLadder(ladderData) {
    try {
      const response = await apiPost('endpoints/ladders.php', {
        action: 'create',
        ...ladderData
      });
      return response;
    } catch (error) {
      console.error('Error adding ladder:', error);
      throw error;
    }
  }

  async function updateLadder(ladderId, ladderData) {
    try {
      const response = await apiPost('endpoints/ladders.php', {
        action: 'update',
        id: ladderId,
        ...ladderData
      });
      return response;
    } catch (error) {
      console.error('Error updating ladder:', error);
      throw error;
    }
  }

  async function deleteLadder(ladderId) {
    try {
      const response = await apiPost('endpoints/ladders.php', {
        action: 'delete',
        id: ladderId
      });
      return response;
    } catch (error) {
      console.error('Error deleting ladder:', error);
      throw error;
    }
  }

  async function addPlayer(playerData) {
    try {
      const response = await apiPost('endpoints/players.php', {
        op: 'add',  // API expects 'add', not 'create'
        ...playerData
      });
      return response;
    } catch (error) {
      console.error('Error adding player:', error);
      throw error;
    }
  }

  async function updatePlayer(playerId, playerData) {
    try {
      const response = await apiPost('endpoints/players.php', {
        op: 'update',  // API expects 'op', not 'action'
        id: playerId,
        ...playerData
      });
      return response;
    } catch (error) {
      console.error('Error updating player:', error);
      throw error;
    }
  }

  async function deletePlayer(playerId) {
    try {
      const response = await apiPost('endpoints/players.php', {
        op: 'delete',  // API expects 'op', not 'action'
        id: playerId
      });
      return response;
    } catch (error) {
      console.error('Error deleting player:', error);
      throw error;
    }
  }

  async function updateActiveLaddersArray() {
    try {
      const ladders = await getAllLadders();
      window.activeLadders = ladders.filter(l => l.status === 'active');
      if (typeof cacheLadders === 'function') {
        cacheLadders(window.activeLadders);
      }
    } catch (error) {
      console.error('Error updating active ladders:', error);
      window.activeLadders = [];
    }
  }

  async function getAllMatches() {
    try {
      console.log('getAllMatches: Making API call to endpoints/matches.php?ladder=all');
      const response = await apiGet('endpoints/matches.php?ladder=all');
      console.log('getAllMatches: API response:', response);
      const matches = response.matches || [];
      console.log('getAllMatches: Returning matches:', matches);
      return matches;
    } catch (error) {
      console.error('Error loading matches:', error);
      return [];
    }
  }

  async function getMatchesForLadder(ladderName) {
    try {
      const response = await apiGet(`endpoints/matches.php?ladder=${encodeURIComponent(ladderName)}`);
      return response.matches || [];
    } catch (error) {
      console.error('Error loading matches for ladder:', error);
      return [];
    }
  }

  async function recordMatch(matchData) {
    try {
      const response = await apiPost('endpoints/matches.php', {
        op: 'create',
        ...matchData
      });
      return response;
    } catch (error) {
      console.error('Error recording match:', error);
      throw error;
    }
  }

  async function cancelMatch(matchId) {
    try {
      console.log('cancelMatch: Cancelling match ID:', matchId);
      const response = await apiPost('endpoints/matches.php', {
        op: 'delete',
        id: matchId
      });
      console.log('cancelMatch: API response:', response);
      return response;
    } catch (error) {
      console.error('Error cancelling match:', error);
      throw error;
    }
  }

  // ---- API wrapper function ----
  async function api(action, data){
    try {
      const response = await apiPost(`${action}.php`, data);
      return response;
    } catch (error) {
      console.error(`API error for ${action}:`, error);
      throw error;
    }
  }

  // ---- Export API functions to global scope ----
  window.API = {
    apiGet,
    apiPost,
    apiGet2,
    apiPost2,
    getAllPlayers,
    getPlayersForLadder,
    getAllActivePlayers,
    getAllLadders,
    addLadder,
    updateLadder,
    deleteLadder,
    addPlayer,
    updatePlayer,
    deletePlayer,
    getAllMatches,
    getMatchesForLadder,
    recordMatch,
    cancelMatch,
    updateActiveLaddersArray,
    api
  };

})();