package com.whatsappclone.repositories;

import com.whatsappclone.entities.Conversation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.UUID;

public interface ConversationRepository extends JpaRepository<Conversation, UUID> {

    @Query("""
            SELECT c FROM Conversation c
            WHERE c.type = 'direct'
            AND EXISTS (SELECT p FROM ConversationParticipant p WHERE p.conversation = c AND p.user.id = :uid1)
            AND EXISTS (SELECT p FROM ConversationParticipant p WHERE p.conversation = c AND p.user.id = :uid2)
            """)
    Optional<Conversation> findDirectBetween(@Param("uid1") UUID uid1, @Param("uid2") UUID uid2);
}
