package com.whatsappclone.controllers;

import com.whatsappclone.security.UserPrincipal;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

// [SCAFFOLD] Group management. Implement in phase 5.
@RestController
@RequestMapping("/api/groups")
public class GroupController {

    @PostMapping
    @ResponseStatus(org.springframework.http.HttpStatus.CREATED)
    public Map<String, Object> create(@RequestBody Map<String, Object> body,
                                      @AuthenticationPrincipal UserPrincipal me) {
        throw new UnsupportedOperationException("Implement in phase 5");
    }

    @GetMapping("/{id}")
    public Map<String, Object> get(@PathVariable UUID id) {
        throw new UnsupportedOperationException("Implement in phase 5");
    }

    @PostMapping("/{id}/members")
    public void addMembers(@PathVariable UUID id, @RequestBody Map<String, Object> body,
                           @AuthenticationPrincipal UserPrincipal me) {
        throw new UnsupportedOperationException("Implement in phase 5");
    }

    @DeleteMapping("/{id}/members/{userId}")
    @ResponseStatus(org.springframework.http.HttpStatus.NO_CONTENT)
    public void removeMember(@PathVariable UUID id, @PathVariable UUID userId,
                             @AuthenticationPrincipal UserPrincipal me) {
        throw new UnsupportedOperationException("Implement in phase 5");
    }

    @PostMapping("/{id}/members/{userId}/promote")
    public void promote(@PathVariable UUID id, @PathVariable UUID userId,
                        @AuthenticationPrincipal UserPrincipal me) {
        throw new UnsupportedOperationException("Implement in phase 5");
    }
}
