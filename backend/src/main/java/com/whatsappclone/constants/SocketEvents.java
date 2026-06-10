package com.whatsappclone.constants;

// [COMPLETE] Canonical realtime event names (mirror frontend constants).
public final class SocketEvents {
    private SocketEvents() {}
    public static final String USER_ONLINE          = "USER_ONLINE";
    public static final String USER_OFFLINE         = "USER_OFFLINE";
    public static final String MESSAGE_SENT         = "MESSAGE_SENT";
    public static final String MESSAGE_RECEIVED     = "MESSAGE_RECEIVED";
    public static final String MESSAGE_DELIVERED    = "MESSAGE_DELIVERED";
    public static final String MESSAGE_READ         = "MESSAGE_READ";
    public static final String USER_TYPING          = "USER_TYPING";
    public static final String USER_STOPPED_TYPING  = "USER_STOPPED_TYPING";
    public static final String GROUP_MESSAGE        = "GROUP_MESSAGE";
    public static final String VOICE_MESSAGE        = "VOICE_MESSAGE";
    public static final String MESSAGE_EDITED       = "MESSAGE_EDITED";
    public static final String MESSAGE_DELETED      = "MESSAGE_DELETED";
    public static final String MESSAGE_REACTION     = "MESSAGE_REACTION";
}
