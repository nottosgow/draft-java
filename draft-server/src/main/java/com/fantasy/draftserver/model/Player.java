package com.fantasy.draftserver.model;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "players")
public class Player {
    @Id
    private String id;
    private String name;
    private int rating;
    private String position; // e.g., ST, LW, RW, CM, CB, GK, etc.
    private String club;
    private String nationality;
    private String imageUrl;
    
    // EAFC Overall Card Attributes (for GKs: diving, handling, kicking, reflexes, speed, positioning)
    private int pace;
    private int shooting;
    private int passing;
    private int dribbling;
    private int defending;
    private int physic;

    public Player() {}

    public Player(String id, String name, int rating, String position, String club, String nationality, String imageUrl,
                  int pace, int shooting, int passing, int dribbling, int defending, int physic) {
        this.id = id;
        this.name = name;
        this.rating = rating;
        this.position = position;
        this.club = club;
        this.nationality = nationality;
        this.imageUrl = imageUrl;
        this.pace = pace;
        this.shooting = shooting;
        this.passing = passing;
        this.dribbling = dribbling;
        this.defending = defending;
        this.physic = physic;
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public int getRating() {
        return rating;
    }

    public void setRating(int rating) {
        this.rating = rating;
    }

    public String getPosition() {
        return position;
    }

    public void setPosition(String position) {
        this.position = position;
    }

    public String getClub() {
        return club;
    }

    public void setClub(String club) {
        this.club = club;
    }

    public String getNationality() {
        return nationality;
    }

    public void setNationality(String nationality) {
        this.nationality = nationality;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public void setImageUrl(String imageUrl) {
        this.imageUrl = imageUrl;
    }

    public int getPace() {
        return pace;
    }

    public void setPace(int pace) {
        this.pace = pace;
    }

    public int getShooting() {
        return shooting;
    }

    public void setShooting(int shooting) {
        this.shooting = shooting;
    }

    public int getPassing() {
        return passing;
    }

    public void setPassing(int passing) {
        this.passing = passing;
    }

    public int getDribbling() {
        return dribbling;
    }

    public void setDribbling(int dribbling) {
        this.dribbling = dribbling;
    }

    public int getDefending() {
        return defending;
    }

    public void setDefending(int defending) {
        this.defending = defending;
    }

    public int getPhysic() {
        return physic;
    }

    public void setPhysic(int physic) {
        this.physic = physic;
    }
}
