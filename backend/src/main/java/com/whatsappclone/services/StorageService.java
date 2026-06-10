package com.whatsappclone.services;

import org.springframework.core.io.Resource;
import org.springframework.web.multipart.MultipartFile;

// [COMPLETE] Storage abstraction. Swap the implementation for Cloudinary later
// without touching controllers/services (Dependency Inversion).
public interface StorageService {
    /** @return opaque storage key (or URL) used later for load/delete. */
    String store(MultipartFile file, String folder);
    Resource load(String key);
    void delete(String key);
}
