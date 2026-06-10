package com.whatsappclone.repositories;

import com.whatsappclone.entities.VoiceMessage;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.UUID;

// [SCAFFOLD]
public interface VoiceMessageRepository extends JpaRepository<VoiceMessage, UUID> {
    Optional<VoiceMessage> findByMessageId(UUID messageId);
}
