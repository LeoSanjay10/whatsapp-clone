package com.whatsappclone.entities;

import jakarta.persistence.*;
import lombok.*;
import java.time.Instant;
import java.util.UUID;

// [COMPLETE] Application user.
@Entity @Table(name = "users")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class User {
    @Id @GeneratedValue
    private UUID id;

    @Column(nullable = false, unique = true, length = 50)
    private String username;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(nullable = false)
    private String password; // BCrypt hash

    @Column(name = "profile_picture", length = 512)
    private String profilePicture;

    @Column(length = 255)
    @Builder.Default
    private String about = "Hey there! I am using WhatsApp.";

    @Column(name = "last_seen")
    private Instant lastSeen;

    @Column(name = "online_status", nullable = false)
    @Builder.Default
    private boolean onlineStatus = false;

    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private Instant createdAt = Instant.now();
}
