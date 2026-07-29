package com.fantasy.draftserver.model;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class DraftSession {
    public enum Status {
        LOBBY,
        DRAFTING,
        COMPLETED
    }

    private Status status = Status.LOBBY;
    private List<String> participants = new ArrayList<>();
    private List<String> draftOrder = new ArrayList<>();
    private int currentTurnIndex = 0; // index in draftOrder
    private int currentPickNumber = 1;
    private int currentRound = 1;
    private int totalRounds = 11; // Standard squad size
    private List<DraftPick> picks = new ArrayList<>();
    private Map<String, List<Player>> teams = new HashMap<>(); // participantId -> list of picked players

    public DraftSession() {}

    public Status getStatus() {
        return status;
    }

    public void setStatus(Status status) {
        this.status = status;
    }

    public List<String> getParticipants() {
        return participants;
    }

    public void setParticipants(List<String> participants) {
        this.participants = participants;
    }

    public List<String> getDraftOrder() {
        return draftOrder;
    }

    public void setDraftOrder(List<String> draftOrder) {
        this.draftOrder = draftOrder;
    }

    public int getCurrentTurnIndex() {
        return currentTurnIndex;
    }

    public void setCurrentTurnIndex(int currentTurnIndex) {
        this.currentTurnIndex = currentTurnIndex;
    }

    public int getCurrentPickNumber() {
        return currentPickNumber;
    }

    public void setCurrentPickNumber(int currentPickNumber) {
        this.currentPickNumber = currentPickNumber;
    }

    public int getCurrentRound() {
        return currentRound;
    }

    public void setCurrentRound(int currentRound) {
        this.currentRound = currentRound;
    }

    public int getTotalRounds() {
        return totalRounds;
    }

    public void setTotalRounds(int totalRounds) {
        this.totalRounds = totalRounds;
    }

    public List<DraftPick> getPicks() {
        return picks;
    }

    public void setPicks(List<DraftPick> picks) {
        this.picks = picks;
    }

    public Map<String, List<Player>> getTeams() {
        return teams;
    }

    public void setTeams(Map<String, List<Player>> teams) {
        this.teams = teams;
    }

    /**
     * Helper to get the participant ID who is currently on the clock.
     */
    public String getCurrentDrafter() {
        if (draftOrder.isEmpty() || status != Status.DRAFTING) {
            return null;
        }
        return draftOrder.get(currentTurnIndex);
    }
}
