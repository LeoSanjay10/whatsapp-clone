package com.whatsappclone.services;

import com.whatsappclone.constants.SocketEvents;
import com.whatsappclone.dto.MessageDto;
import com.whatsappclone.entities.Conversation;
import com.whatsappclone.entities.Message;
import com.whatsappclone.entities.User;
import com.whatsappclone.exceptions.ApiException;
import com.whatsappclone.repositories.ConversationParticipantRepository;
import com.whatsappclone.repositories.ConversationRepository;
import com.whatsappclone.repositories.MessageRepository;
import com.whatsappclone.repositories.UserRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@Transactional(readOnly = true)
public class MessageService {

    private final MessageRepository messages;
    private final ConversationRepository conversations;
    private final ConversationParticipantRepository participants;
    private final UserRepository users;
    private final SimpMessagingTemplate messaging;

    public MessageService(MessageRepository messages,
                          ConversationRepository conversations,
                          ConversationParticipantRepository participants,
                          UserRepository users,
                          SimpMessagingTemplate messaging) {
        this.messages = messages;
        this.conversations = conversations;
        this.participants = participants;
        this.users = users;
        this.messaging = messaging;
    }

    public List<MessageDto> getMessages(UUID conversationId, UUID userId, UUID before, int limit) {
        participants.findByConversationIdAndUserId(conversationId, userId)
                .orElseThrow(() -> ApiException.forbidden("Not a participant"));

        List<Message> result;
        if (before != null) {
            Message pivot = messages.findById(before)
                    .orElseThrow(() -> ApiException.notFound("Message not found"));
            result = messages.findBeforeCursor(conversationId, pivot.getCreatedAt(), PageRequest.of(0, limit));
        } else {
            result = messages.findByConversationIdOrderByCreatedAtDesc(conversationId, PageRequest.of(0, limit));
        }

        // Convert to chronological order for the client
        List<Message> ordered = new java.util.ArrayList<>(result);
        Collections.reverse(ordered);
        return ordered.stream().map(MessageDto::from).toList();
    }

    @Transactional
    public MessageDto send(UUID conversationId, UUID senderId, String content, String type, String tempId) {
        Conversation conv = conversations.findById(conversationId)
                .orElseThrow(() -> ApiException.notFound("Conversation not found"));

        participants.findByConversationIdAndUserId(conversationId, senderId)
                .orElseThrow(() -> ApiException.forbidden("Not a participant"));

        User sender = users.findById(senderId).orElseThrow();

        Message msg = messages.save(Message.builder()
                .conversation(conv)
                .sender(sender)
                .content(content)
                .type(type != null ? type : "text")
                .status("sent")
                .build());

        conv.setUpdatedAt(Instant.now());
        conversations.save(conv);

        // Increment unread for other participants
        participants.findByConversationId(conversationId).stream()
                .filter(p -> !p.getUser().getId().equals(senderId))
                .forEach(p -> {
                    p.setUnreadCount(p.getUnreadCount() + 1);
                    participants.save(p);
                });

        MessageDto dto = new MessageDto(
                msg.getId(), msg.getConversation().getId(),
                msg.getSender().getId(), msg.getSender().getUsername(),
                msg.getContent(), msg.getType(), msg.getStatus(),
                null, false, msg.getCreatedAt(), tempId
        );

        // Fan out to all subscribers of this conversation topic
        messaging.convertAndSend(
                "/topic/conversation." + conversationId,
                Map.of("event", SocketEvents.MESSAGE_RECEIVED, "payload", dto));

        return dto;
    }
}
