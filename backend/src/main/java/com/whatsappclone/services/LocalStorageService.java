package com.whatsappclone.services;

import com.whatsappclone.exceptions.ApiException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.io.*;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.*;
import java.util.UUID;

// [COMPLETE] Local-filesystem storage for development.
// Activated by app.storage.provider=local (default).
@Service
@ConditionalOnProperty(name = "app.storage.provider", havingValue = "local", matchIfMissing = true)
public class LocalStorageService implements StorageService {

    private final Path root;

    public LocalStorageService(@Value("${app.storage.local-path}") String localPath) {
        this.root = Paths.get(localPath).toAbsolutePath().normalize();
        try { Files.createDirectories(root); }
        catch (IOException e) { throw new IllegalStateException("Cannot create storage dir", e); }
    }

    @Override
    public String store(MultipartFile file, String folder) {
        try {
            String ext = "";
            String original = file.getOriginalFilename();
            if (original != null && original.contains(".")) {
                ext = original.substring(original.lastIndexOf('.'));
            }
            String key = folder + "/" + UUID.randomUUID() + ext;
            Path target = root.resolve(key).normalize();
            Files.createDirectories(target.getParent());
            Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);
            return key;
        } catch (IOException e) {
            throw ApiException.badRequest("Failed to store file");
        }
    }

    @Override
    public Resource load(String key) {
        try {
            Path file = root.resolve(key).normalize();
            Resource resource = new UrlResource(file.toUri());
            if (!resource.exists()) throw ApiException.notFound("File not found");
            return resource;
        } catch (Exception e) {
            throw ApiException.notFound("File not found");
        }
    }

    @Override
    public void delete(String key) {
        try { Files.deleteIfExists(root.resolve(key).normalize()); }
        catch (IOException ignored) { }
    }
}
