package com.whatsappclone.services;

import com.whatsappclone.dto.ConversationDto;
import com.whatsappclone.dto.MessageDto;
import com.whatsappclone.dto.UserDto;
import com.whatsappclone.entities.Conversation;
import com.whatsappclone.entities.ConversationParticipant;
import com.whatsappclone.entities.Group;
import com.whatsappclone.entities.User;
import com.whatsappclone.exceptions.ApiException;
import com.whatsappclone.repositories.ConversationParticipantRepository;
import com.whatsappclone.repositories.ConversationRepository;
import com.whatsappclone.repositories.MessageRepository;
import com.whatsappclone.repositories.UserRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
@Transactional(readOnly = true)
public class ConversationService {

    private final ConversationRepository conversations;
    private final ConversationParticipantRepository participants;
    private final MessageRepository messages;
    private final UserRepository users;

    public ConversationService(ConversationRepository conversations,
                               ConversationParticipantRepository participants,
                               MessageRepository messages,
                               UserRepository users) {
        this.conversations = conversations;
        this.participants = participants;
        this.messages = messages;
        this.users = users;
    }

    public List<ConversationDto> listForUser(UUID userId) {
        return participants.findByUserId(userId).stream()
                .map(p -> toDto(p, userId))
                .sorted(Comparator.comparing(
                        (ConversationDto d) -> d.lastMessage() != null ? d.lastMessage().createdAt() : Instant.EPOCH,
                        Comparator.reverseOrder()))
                .toList();
    }

    @Transactional
    public ConversationDto getOrCreateDirect(UUID myUserId, UUID otherUserId) {
        Optional<Conversation> existing = conversations.findDirectBetween(myUserId, otherUserId);
        if (existing.isPresent()) {
            ConversationParticipant p = participants
                    .findByConversationIdAndUserId(existing.get().getId(), myUserId)
                    .orElseThrow();
            return toDto(p, myUserId);
        }

        User me = users.findById(myUserId).orElseThrow();
        User other = users.findById(otherUserId)
                .orElseThrow(() -> ApiException.notFound("User not found"));

        Conversation conv = conversations.save(Conversation.builder().type("direct").build());
        participants.save(ConversationParticipant.builder().conversation(conv).user(me).build());
        participants.save(ConversationParticipant.builder().conversation(conv).user(other).build());

        ConversationParticipant myPart = participants
                .findByConversationIdAndUserId(conv.getId(), myUserId)
                .orElseThrow();
        return toDto(myPart, myUserId);
    }

    @Transactional
    public void markRead(UUID conversationId, UUID userId) {
        participants.findByConversationIdAndUserId(conversationId, userId).ifPresent(p -> {
            p.setUnreadCount(0);
            List<com.whatsappclone.entities.Message> last =
                    messages.findLastByConversationId(conversationId, PageRequest.of(0, 1));
            if (!last.isEmpty()) p.setLastReadMessageId(last.get(0).getId());
            participants.save(p);
        });
    }

    private ConversationDto toDto(ConversationParticipant p, UUID myUserId) {
        Conversation conv = p.getConversation();
        List<com.whatsappclone.entities.Message> lastList =
                messages.findByConversationIdOrderByCreatedAtDesc(conv.getId(), PageRequest.of(0, 1));
        MessageDto lastMsg = lastList.isEmpty() ? null : MessageDto.from(lastList.get(0));

        if ("direct".equals(conv.getType())) {
            ConversationParticipant otherPart = participants.findByConversationId(conv.getId())
                    .stream()
                    .filter(cp -> !cp.getUser().getId().equals(myUserId))
                    .findFirst()
                    .orElse(null);
            User other = otherPart != null ? otherPart.getUser() : null;

            return new ConversationDto(
                    conv.getId(), "direct",
                    other != null ? other.getUsername() : "Unknown",
                    other != null ? other.getProfilePicture() : null,
                    other != null && other.isOnlineStatus(),
                    other != null ? other.getLastSeen() : null,
                    lastMsg, p.getUnreadCount(), p.isPinned(),
                    other != null ? UserDto.from(other) : null
            );
        } else {
            Group grp = conv.getGroup();
            return new ConversationDto(
                    conv.getId(), "group",
                    grp != null ? grp.getName() : "Group",
                    grp != null ? grp.getImage() : null,
                    false, null,
                    lastMsg, p.getUnreadCount(), p.isPinned(),
                    null
            );
        }
    }
}
