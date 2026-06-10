package com.whatsappclone.dto;

import com.whatsappclone.entities.User;
import java.time.Instant;
import java.util.UUID;

// [COMPLETE] Public-safe user projection (never expose the password hash).
public record UserDto(
        UUID id, String username, String email,
        String profilePicture, String about,
        boolean onlineStatus, Instant lastSeen) {

    public static UserDto from(User u) {
        return new UserDto(u.getId(), u.getUsername(), u.getEmail(),
                u.getProfilePicture(), u.getAbout(), u.isOnlineStatus(), u.getLastSeen());
    }
}
