package com.whatsappclone.repositories;

import com.whatsappclone.entities.ConversationParticipant;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ConversationParticipantRepository extends JpaRepository<ConversationParticipant, UUID> {
    List<ConversationParticipant> findByUserId(UUID userId);
    Optional<ConversationParticipant> findByConversationIdAndUserId(UUID conversationId, UUID userId);
    List<ConversationParticipant> findByConversationId(UUID conversationId);
    boolean existsByConversationIdAndUserId(UUID conversationId, UUID userId);
}
