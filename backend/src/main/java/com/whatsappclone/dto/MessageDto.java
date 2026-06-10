package com.whatsappclone.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.whatsappclone.entities.Message;

import java.time.Instant;
import java.util.UUID;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record MessageDto(
        UUID id,
        UUID conversationId,
        UUID senderId,
        String senderName,
        String content,
        String type,
        String status,
        UUID replyToId,
        boolean edited,
        Instant createdAt,
        String tempId
) {
    public static MessageDto from(Message m) {
        return new MessageDto(
                m.getId(),
                m.getConversation().getId(),
                m.getSender().getId(),
                m.getSender().getUsername(),
                m.isDeletedForEveryone() ? null : m.getContent(),
                m.getType(),
                m.getStatus(),
                m.getReplyTo() != null ? m.getReplyTo().getId() : null,
                m.isEdited(),
                m.getCreatedAt(),
                null
        );
    }

    public MessageDto withTempId(String tempId) {
        return new MessageDto(id, conversationId, senderId, senderName,
                content, type, status, replyToId, edited, createdAt, tempId);
    }
}
