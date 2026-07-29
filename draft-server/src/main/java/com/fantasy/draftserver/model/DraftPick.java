package com.fantasy.draftserver.model;

import jakarta.persistence.*;

@Entity
@Table(name = "draft_picks")
public class DraftPick {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private int pickNumber;
    private int round;
    private String participantId;
    private String slotPosition; // e.g. ST, LW, CB1

    @ManyToOne
    @JoinColumn(name = "player_id")
    private Player player;

    public DraftPick() {}

    public DraftPick(int pickNumber, int round, String participantId, Player player, String slotPosition) {
        this.pickNumber = pickNumber;
        this.round = round;
        this.participantId = participantId;
        this.player = player;
        this.slotPosition = slotPosition;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public int getPickNumber() {
        return pickNumber;
    }

    public void setPickNumber(int pickNumber) {
        this.pickNumber = pickNumber;
    }

    public int getRound() {
        return round;
    }

    public void setRound(int round) {
        this.round = round;
    }

    public String getParticipantId() {
        return participantId;
    }

    public void setParticipantId(String participantId) {
        this.participantId = participantId;
    }

    public Player getPlayer() {
        return player;
    }

    public void setPlayer(Player player) {
        this.player = player;
    }

    public String getSlotPosition() {
        return slotPosition;
    }

    public void setSlotPosition(String slotPosition) {
        this.slotPosition = slotPosition;
    }
}
