package com.fantasy.draftserver.controller;

import com.fantasy.draftserver.model.DraftPick;
import com.fantasy.draftserver.model.DraftSession;
import com.fantasy.draftserver.model.Player;
import com.fantasy.draftserver.service.DraftService;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*") // Allow frontend requests during development
public class DraftController {

    private final DraftService draftService;
    private final SimpMessagingTemplate messagingTemplate;

    // Spring automatically injects DraftService and SimpMessagingTemplate here
    public DraftController(DraftService draftService, SimpMessagingTemplate messagingTemplate) {
        this.draftService = draftService;
        this.messagingTemplate = messagingTemplate;
    }

    @GetMapping("/players")
    public List<Player> getAllPlayers() {
        return draftService.getPlayerCatalog();
    }

    @GetMapping("/players/available")
    public List<Player> getAvailablePlayers() {
        return draftService.getAvailablePlayers();
    }

    @GetMapping("/draft/session")
    public DraftSession getDraftSession() {
        return draftService.getDraftSession();
    }

    @PostMapping("/draft/participants")
    public ResponseEntity<String> addParticipant(@RequestParam String name) {
        boolean added = draftService.addParticipant(name);
        if (added) {
            // Broadcast the updated session (with new participant list) to all clients
            messagingTemplate.convertAndSend("/topic/draft", draftService.getDraftSession());
            return ResponseEntity.ok("Participant '" + name + "' added to lobby.");
        }
        return ResponseEntity.badRequest().body("Failed to add participant. Draft might have already started or participant exists.");
    }

    @PostMapping("/draft/start")
    public ResponseEntity<String> startDraft() {
        boolean started = draftService.startDraft();
        if (started) {
            // Broadcast the started session (with draft order) to all clients
            messagingTemplate.convertAndSend("/topic/draft", draftService.getDraftSession());
            return ResponseEntity.ok("Draft started!");
        }
        return ResponseEntity.badRequest().body("Failed to start draft. Ensure session is in LOBBY status and has participants.");
    }

    @PostMapping("/draft/pick")
    public ResponseEntity<?> makePick(@RequestParam String participantId, 
                                      @RequestParam String playerId,
                                      @RequestParam String slotPosition) {
        try {
            DraftPick pick = draftService.makePick(participantId, playerId, slotPosition);
            // Broadcast the updated session (with new picks and turn index) to all clients
            messagingTemplate.convertAndSend("/topic/draft", draftService.getDraftSession());
            return ResponseEntity.ok(pick);
        } catch (IllegalArgumentException | IllegalStateException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PostMapping("/draft/reset")
    public ResponseEntity<String> resetDraft() {
        draftService.resetDraft();
        // Broadcast the reset session (with status LOBBY and empty fields) to all clients
        messagingTemplate.convertAndSend("/topic/draft", draftService.getDraftSession());
        return ResponseEntity.ok("Draft session has been reset.");
    }
}
