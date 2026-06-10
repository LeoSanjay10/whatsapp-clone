package com.whatsappclone.repositories;

import com.whatsappclone.entities.Message;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface MessageRepository extends JpaRepository<Message, UUID> {

    List<Message> findByConversationIdOrderByCreatedAtDesc(UUID conversationId, Pageable pageable);

    @Query("SELECT m FROM Message m WHERE m.conversation.id = :convId AND m.createdAt < :before ORDER BY m.createdAt DESC")
    List<Message> findBeforeCursor(@Param("convId") UUID convId, @Param("before") Instant before, Pageable pageable);

    @Query("SELECT m FROM Message m WHERE m.conversation.id = :convId ORDER BY m.createdAt DESC")
    List<Message> findLastByConversationId(@Param("convId") UUID convId, Pageable pageable);
}
