package com.fantasy.draftserver.service;

import com.fantasy.draftserver.model.DraftPick;
import com.fantasy.draftserver.model.DraftSession;
import com.fantasy.draftserver.model.Player;
import com.fantasy.draftserver.repository.DraftPickRepository;
import com.fantasy.draftserver.repository.PlayerRepository;
import jakarta.annotation.PostConstruct;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

@Service
public class DraftService {

    private final PlayerRepository playerRepository;
    private final DraftPickRepository draftPickRepository;
    
    private final List<Player> playerCatalog = new ArrayList<>();
    private final DraftSession draftSession = new DraftSession();
    
    // Spring automatically injects our database repositories here
    public DraftService(PlayerRepository playerRepository, DraftPickRepository draftPickRepository) {
        this.playerRepository = playerRepository;
        this.draftPickRepository = draftPickRepository;
        
        // Setup a default total rounds for test draft
        draftSession.setTotalRounds(15); 
    }

    @PostConstruct
    public synchronized void init() {
        // 1. Seed players in the database if empty or containing old dummy data
        if (playerRepository.count() < 100) {
            playerRepository.deleteAll(); // clear the old dummy data
            seedPlayers();
            playerRepository.saveAll(playerCatalog);
        } else {
            // Load existing database players into the in-memory catalog
            playerCatalog.addAll(playerRepository.findAll());
        }
        
        // 2. Rebuild the draft session state if there is active history in the database
        rebuildSessionFromDatabase();
    }

    private void seedPlayers() {
        try (java.io.InputStream is = getClass().getClassLoader().getResourceAsStream("players.csv")) {
            if (is == null) {
                System.err.println("players.csv not found in classpath!");
                return;
            }
            try (java.io.BufferedReader reader = new java.io.BufferedReader(new java.io.InputStreamReader(is, java.nio.charset.StandardCharsets.UTF_8))) {
                String headerLine = reader.readLine(); // Read header line
                if (headerLine == null) return;
                
                List<String> headers = parseCsvLine(headerLine);
                
                // Dynamically resolve indices by header names
                int idIdx = headers.indexOf("player_id");
                int nameIdx = headers.indexOf("short_name");
                int posIdx = headers.indexOf("player_positions");
                int ratingIdx = headers.indexOf("overall");
                int clubIdx = headers.indexOf("club_name");
                int nationIdx = headers.indexOf("nationality_name");
                int imageIdx = headers.indexOf("player_face_url");
                
                // Outfield indices
                int paceIdx = headers.indexOf("pace");
                int shootingIdx = headers.indexOf("shooting");
                int passingIdx = headers.indexOf("passing");
                int dribblingIdx = headers.indexOf("dribbling");
                int defendingIdx = headers.indexOf("defending");
                int physicIdx = headers.indexOf("physic");
                
                // Goalkeeper indices
                int divIdx = headers.indexOf("goalkeeping_diving");
                int hanIdx = headers.indexOf("goalkeeping_handling");
                int kicIdx = headers.indexOf("goalkeeping_kicking");
                int posgIdx = headers.indexOf("goalkeeping_positioning");
                int refIdx = headers.indexOf("goalkeeping_reflexes");
                int spdIdx = headers.indexOf("goalkeeping_speed");

                String line;
                while ((line = reader.readLine()) != null) {
                    if (line.trim().isEmpty()) continue;
                    List<String> values = parseCsvLine(line);
                    if (values.size() <= Math.max(imageIdx, Math.max(refIdx, spdIdx))) continue;
                    
                    String id = values.get(idIdx);
                    String name = values.get(nameIdx);
                    String rawPositions = values.get(posIdx);
                    String position = rawPositions.replace("\"", "").split(",")[0].trim();
                    
                    int rating = 75;
                    try {
                        rating = Integer.parseInt(values.get(ratingIdx));
                    } catch (NumberFormatException e) {
                        // fallback
                    }
                    
                    String club = values.get(clubIdx);
                    String nationality = values.get(nationIdx);
                    String imageUrl = values.get(imageIdx);
                    
                    int pace = 0;
                    int shooting = 0;
                    int passing = 0;
                    int dribbling = 0;
                    int defending = 0;
                    int physic = 0;
                    
                    try {
                        if ("GK".equals(position)) {
                            // GK card stats: DIV, HAN, KIC, REF, SPD, POS
                            pace = (int) Double.parseDouble(values.get(divIdx));
                            shooting = (int) Double.parseDouble(values.get(hanIdx));
                            passing = (int) Double.parseDouble(values.get(kicIdx));
                            dribbling = (int) Double.parseDouble(values.get(refIdx));
                            defending = (int) Double.parseDouble(values.get(spdIdx));
                            physic = (int) Double.parseDouble(values.get(posgIdx));
                        } else {
                            // Outfield stats: PAC, SHO, PAS, DRI, DEF, PHY
                            pace = (int) Double.parseDouble(values.get(paceIdx));
                            shooting = (int) Double.parseDouble(values.get(shootingIdx));
                            passing = (int) Double.parseDouble(values.get(passingIdx));
                            dribbling = (int) Double.parseDouble(values.get(dribblingIdx));
                            defending = (int) Double.parseDouble(values.get(defendingIdx));
                            physic = (int) Double.parseDouble(values.get(physicIdx));
                        }
                    } catch (Exception e) {
                        // fallback to 0
                    }
                    
                    playerCatalog.add(new Player(id, name, rating, position, club, nationality, imageUrl,
                            pace, shooting, passing, dribbling, defending, physic));
                }
            }
        } catch (java.io.IOException e) {
            System.err.println("Error seeding players: " + e.getMessage());
            e.printStackTrace();
        }
    }

    private List<String> parseCsvLine(String line) {
        List<String> values = new ArrayList<>();
        StringBuilder sb = new StringBuilder();
        boolean inQuotes = false;
        for (int i = 0; i < line.length(); i++) {
            char c = line.charAt(i);
            if (c == '"') {
                inQuotes = !inQuotes;
            } else if (c == ',' && !inQuotes) {
                values.add(sb.toString().trim());
                sb.setLength(0);
            } else {
                sb.append(c);
            }
        }
        values.add(sb.toString().trim());
        return values;
    }

    private void rebuildSessionFromDatabase() {
        List<DraftPick> dbPicks = draftPickRepository.findAll();
        if (dbPicks.isEmpty()) {
            return;
        }

        // Rebuild unique participants from previous draft pick rows
        Set<String> uniqueParticipants = new LinkedHashSet<>();
        for (DraftPick pick : dbPicks) {
            uniqueParticipants.add(pick.getParticipantId());
        }

        List<String> participantList = new ArrayList<>(uniqueParticipants);
        draftSession.setParticipants(participantList);
        draftSession.setDraftOrder(participantList);

        // Re-initialize squad teams
        for (String participant : participantList) {
            draftSession.getTeams().put(participant, new ArrayList<>());
        }

        // Pop picks list and map squad players
        draftSession.setPicks(new ArrayList<>(dbPicks));
        for (DraftPick pick : dbPicks) {
            draftSession.getTeams().get(pick.getParticipantId()).add(pick.getPlayer());
        }

        // Re-compute round and active turn index
        int pickCount = dbPicks.size();
        int totalParticipants = participantList.size();

        if (pickCount > 0 && totalParticipants > 0) {
            draftSession.setStatus(DraftSession.Status.DRAFTING);
            int turnIndex = 0;
            int round = 1;
            int totalRounds = draftSession.getTotalRounds();

            for (int i = 0; i < pickCount; i++) {
                boolean isCurrentRoundOdd = (round % 2 != 0);
                if (isCurrentRoundOdd) {
                    if (turnIndex < totalParticipants - 1) {
                        turnIndex++;
                    } else {
                        round++;
                    }
                } else {
                    if (turnIndex > 0) {
                        turnIndex--;
                    } else {
                        round++;
                    }
                }
            }

            draftSession.setCurrentTurnIndex(turnIndex);
            draftSession.setCurrentRound(round);
            draftSession.setCurrentPickNumber(pickCount + 1);

            if (round > totalRounds) {
                draftSession.setStatus(DraftSession.Status.COMPLETED);
            }
        }
    }

    public synchronized List<Player> getPlayerCatalog() {
        return playerRepository.findAll();
    }

    public synchronized List<Player> getAvailablePlayers() {
        List<Player> allPlayers = playerRepository.findAll();
        List<DraftPick> allPicks = draftPickRepository.findAll();
        
        Set<String> pickedPlayerIds = allPicks.stream()
                .map(pick -> pick.getPlayer().getId())
                .collect(Collectors.toSet());
                
        return allPlayers.stream()
                .filter(p -> !pickedPlayerIds.contains(p.getId()))
                .collect(Collectors.toList());
    }

    public synchronized DraftSession getDraftSession() {
        return draftSession;
    }

    public synchronized boolean addParticipant(String participantId) {
        if (draftSession.getStatus() != DraftSession.Status.LOBBY) {
            return false;
        }
        if (!draftSession.getParticipants().contains(participantId)) {
            draftSession.getParticipants().add(participantId);
            draftSession.getTeams().put(participantId, new ArrayList<>());
            return true;
        }
        return false;
    }

    public synchronized boolean removeParticipant(String participantId) {
        if (draftSession.getStatus() != DraftSession.Status.LOBBY) {
            return false;
        }
        if (draftSession.getParticipants().contains(participantId)) {
            draftSession.getParticipants().remove(participantId);
            draftSession.getTeams().remove(participantId);
            return true;
        }
        return false;
    }

    public synchronized boolean startDraft() {
        if (draftSession.getStatus() != DraftSession.Status.LOBBY) {
            return false;
        }
        if (draftSession.getParticipants().isEmpty()) {
            return false;
        }

        // Delete all old selections from PostgreSQL
        draftPickRepository.deleteAll();

        // Setup draft order
        draftSession.setDraftOrder(new ArrayList<>(draftSession.getParticipants()));
        draftSession.setStatus(DraftSession.Status.DRAFTING);
        draftSession.setCurrentTurnIndex(0);
        draftSession.setCurrentPickNumber(1);
        draftSession.setCurrentRound(1);
        draftSession.getPicks().clear();

        // Clear teams mapping
        for (String participant : draftSession.getParticipants()) {
            draftSession.getTeams().put(participant, new ArrayList<>());
        }
        return true;
    }

    public synchronized DraftPick makePick(String participantId, String playerId, String slotPosition) {
        if (draftSession.getStatus() != DraftSession.Status.DRAFTING) {
            throw new IllegalStateException("Draft is not active");
        }

        String currentDrafter = draftSession.getCurrentDrafter();
        if (currentDrafter == null || !currentDrafter.equalsIgnoreCase(participantId)) {
            throw new IllegalArgumentException("It is not participant " + participantId + "'s turn. Current turn: " + currentDrafter);
        }

        Player selectedPlayer = playerRepository.findById(playerId)
                .orElseThrow(() -> new IllegalArgumentException("Player not found in catalog"));

        // Check if player is already picked in the database
        boolean alreadyPicked = draftPickRepository.findAll().stream()
                .anyMatch(p -> p.getPlayer().getId().equals(playerId));
        if (alreadyPicked) {
            throw new IllegalArgumentException("Player " + selectedPlayer.getName() + " has already been drafted.");
        }

        // Create the DraftPick Entity
        DraftPick pick = new DraftPick(
                draftSession.getCurrentPickNumber(),
                draftSession.getCurrentRound(),
                participantId,
                selectedPlayer,
                slotPosition
        );

        // Save to database (this persists it!)
        DraftPick savedPick = draftPickRepository.save(pick);

        // Track in-memory session caches
        draftSession.getPicks().add(savedPick);
        draftSession.getTeams().get(participantId).add(selectedPlayer);

        // Advance to next turn
        advanceTurn();

        return savedPick;
    }

    private void advanceTurn() {
        int totalParticipants = draftSession.getDraftOrder().size();
        boolean isCurrentRoundOdd = (draftSession.getCurrentRound() % 2 != 0);

        if (isCurrentRoundOdd) {
            if (draftSession.getCurrentTurnIndex() < totalParticipants - 1) {
                draftSession.setCurrentTurnIndex(draftSession.getCurrentTurnIndex() + 1);
            } else {
                draftSession.setCurrentRound(draftSession.getCurrentRound() + 1);
            }
        } else {
            if (draftSession.getCurrentTurnIndex() > 0) {
                draftSession.setCurrentTurnIndex(draftSession.getCurrentTurnIndex() - 1);
            } else {
                draftSession.setCurrentRound(draftSession.getCurrentRound() + 1);
            }
        }

        if (draftSession.getCurrentRound() > draftSession.getTotalRounds()) {
            draftSession.setStatus(DraftSession.Status.COMPLETED);
        } else {
            draftSession.setCurrentPickNumber(draftSession.getCurrentPickNumber() + 1);
        }
    }

    public synchronized void resetDraft() {
        // Delete all data from PostgreSQL
        draftPickRepository.deleteAll();

        // Reset local variables
        draftSession.setStatus(DraftSession.Status.LOBBY);
        draftSession.setParticipants(new ArrayList<>());
        draftSession.setDraftOrder(new ArrayList<>());
        draftSession.setCurrentTurnIndex(0);
        draftSession.setCurrentPickNumber(1);
        draftSession.setCurrentRound(1);
        draftSession.getPicks().clear();
        draftSession.getTeams().clear();
    }
}
