package com.whatsappclone.entities;

import jakarta.persistence.*;
import lombok.*;
import java.util.UUID;

// [COMPLETE] Voice-note metadata attached 1:1 to a message of type 'voice'.
@Entity @Table(name = "voice_messages")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class VoiceMessage {
    @Id @GeneratedValue
    private UUID id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "message_id", unique = true)
    private Message message;

    @Column(name = "file_key", nullable = false, length = 512)
    private String fileKey;

    @Column(name = "duration_ms", nullable = false)
    private int durationMs;

    // amplitude samples for the waveform bars, stored as JSON
    @Column(columnDefinition = "jsonb")
    private String waveform;

    @Column(name = "mime_type", nullable = false, length = 50)
    @Builder.Default
    private String mimeType = "audio/webm";
}
