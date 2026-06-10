package com.whatsappclone.controllers;

import com.whatsappclone.dto.ConversationDto;
import com.whatsappclone.dto.MessageDto;
import com.whatsappclone.security.UserPrincipal;
import com.whatsappclone.services.ConversationService;
import com.whatsappclone.services.MessageService;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/conversations")
public class ConversationController {

    private final ConversationService conversationService;
    private final MessageService messageService;

    public ConversationController(ConversationService conversationService, MessageService messageService) {
        this.conversationService = conversationService;
        this.messageService = messageService;
    }

    @GetMapping
    public List<ConversationDto> list(@AuthenticationPrincipal UserPrincipal me) {
        return conversationService.listForUser(me.getId());
    }

    @PostMapping("/direct")
    public ConversationDto createDirect(@AuthenticationPrincipal UserPrincipal me,
                                        @RequestBody Map<String, String> body) {
        return conversationService.getOrCreateDirect(me.getId(), UUID.fromString(body.get("userId")));
    }

    @GetMapping("/{id}/messages")
    public List<MessageDto> messages(@PathVariable UUID id,
                                     @RequestParam(required = false) UUID before,
                                     @RequestParam(defaultValue = "30") int limit,
                                     @AuthenticationPrincipal UserPrincipal me) {
        return messageService.getMessages(id, me.getId(), before, limit);
    }

    @PostMapping("/{id}/read")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void markRead(@PathVariable UUID id, @AuthenticationPrincipal UserPrincipal me) {
        conversationService.markRead(id, me.getId());
    }

    @PatchMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void updateFlags(@PathVariable UUID id, @RequestBody Map<String, Object> flags,
                            @AuthenticationPrincipal UserPrincipal me) {
        // Pin/archive/mute — implement when needed
    }
}
