package com.whatsappclone.entities;

import jakarta.persistence.*;
import lombok.*;
import java.util.UUID;

// [COMPLETE] Per-user state within a conversation (unread/pin/archive/mute/read).
@Entity @Table(name = "conversation_participants",
        uniqueConstraints = @UniqueConstraint(columnNames = {"conversation_id", "user_id"}))
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ConversationParticipant {
    @Id @GeneratedValue
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "conversation_id")
    private Conversation conversation;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id")
    private User user;

    @Column(length = 10)
    @Builder.Default
    private String role = "member";

    @Column(name = "unread_count", nullable = false)
    @Builder.Default
    private int unreadCount = 0;

    @Column(nullable = false) @Builder.Default private boolean pinned = false;
    @Column(nullable = false) @Builder.Default private boolean archived = false;
    @Column(nullable = false) @Builder.Default private boolean muted = false;

    @Column(name = "last_read_message_id")
    private UUID lastReadMessageId;
}
