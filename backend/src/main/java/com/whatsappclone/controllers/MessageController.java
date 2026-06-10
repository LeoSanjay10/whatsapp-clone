package com.whatsappclone.controllers;

import com.whatsappclone.dto.MessageDto;
import com.whatsappclone.security.UserPrincipal;
import com.whatsappclone.services.MessageService;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api")
public class MessageController {

    private final MessageService messageService;

    public MessageController(MessageService messageService) {
        this.messageService = messageService;
    }

    @PostMapping("/conversations/{id}/messages")
    @ResponseStatus(HttpStatus.CREATED)
    public MessageDto send(@PathVariable UUID id, @RequestBody Map<String, Object> body,
                           @AuthenticationPrincipal UserPrincipal me) {
        String content = (String) body.get("content");
        String type = (String) body.getOrDefault("type", "text");
        String tempId = (String) body.get("tempId");
        return messageService.send(id, me.getId(), content, type, tempId);
    }

    @PatchMapping("/messages/{id}")
    public Map<String, Object> edit(@PathVariable UUID id, @RequestBody Map<String, Object> body,
                                    @AuthenticationPrincipal UserPrincipal me) {
        throw new UnsupportedOperationException("Edit not yet implemented");
    }

    @DeleteMapping("/messages/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable UUID id,
                       @RequestParam(defaultValue = "me") String scope,
                       @AuthenticationPrincipal UserPrincipal me) {
        throw new UnsupportedOperationException("Delete not yet implemented");
    }

    @PostMapping("/messages/{id}/reactions")
    public Map<String, Object> react(@PathVariable UUID id, @RequestBody Map<String, String> body,
                                     @AuthenticationPrincipal UserPrincipal me) {
        throw new UnsupportedOperationException("Reactions not yet implemented");
    }
}
