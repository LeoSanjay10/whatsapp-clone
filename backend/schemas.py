from datetime import datetime
from typing import List, Optional
from uuid import UUID
from pydantic import BaseModel, EmailStr, Field


class RegisterRequest(BaseModel):
    username: str = Field(min_length=3, max_length=50)
    email: EmailStr
    password: str = Field(min_length=8, max_length=100)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class RefreshRequest(BaseModel):
    refreshToken: str


class LogoutRequest(BaseModel):
    refreshToken: str


class UpdateProfileRequest(BaseModel):
    about: Optional[str] = Field(default=None, max_length=139)
    username: Optional[str] = Field(default=None, min_length=3, max_length=50)
    email: Optional[EmailStr] = None
    remove_picture: Optional[bool] = None


class UserDto(BaseModel):
    id: UUID
    username: str
    email: EmailStr
    profilePicture: Optional[str] = None
    about: Optional[str] = None
    onlineStatus: bool
    lastSeen: Optional[datetime] = None

    model_config = {'from_attributes': True}


class MessageDto(BaseModel):
    id: UUID
    conversationId: UUID
    senderId: UUID
    senderName: str
    content: Optional[str] = None
    type: str
    status: str
    replyToId: Optional[UUID] = None
    replyToContent: Optional[str] = None
    replyToSenderName: Optional[str] = None
    replyToType: Optional[str] = None
    starred: bool = False
    edited: bool
    isForwarded: bool = False
    createdAt: datetime
    tempId: Optional[str] = None

    model_config = {'from_attributes': True}


class ConversationDto(BaseModel):
    id: UUID
    type: str
    title: str
    avatar: Optional[str] = None
    online: bool
    lastSeen: Optional[datetime] = None
    lastMessage: Optional[MessageDto] = None
    unreadCount: int
    pinned: bool
    muted: bool = False
    archived: bool = False
    isFavourite: bool = False
    otherUser: Optional[UserDto] = None
    members: Optional[List[UserDto]] = None
    groupDescription: Optional[str] = None

    model_config = {'from_attributes': True}


class AuthResponse(BaseModel):
    user: UserDto
    accessToken: str
    refreshToken: str


class TokenResponse(BaseModel):
    accessToken: str
    refreshToken: str


class StatusDto(BaseModel):
    id: UUID
    userId: UUID
    username: str
    profilePicture: Optional[str] = None
    contentType: str
    textContent: Optional[str] = None
    mediaUrl: Optional[str] = None
    bgColor: str
    caption: Optional[str] = None
    viewCount: int
    viewedByMe: bool
    expiresAt: datetime
    createdAt: datetime


class CreateStatusRequest(BaseModel):
    contentType: str
    textContent: Optional[str] = Field(default=None, max_length=700)
    mediaUrl: Optional[str] = None
    bgColor: Optional[str] = '#1f2c33'
    caption: Optional[str] = Field(default=None, max_length=300)


class CallRecordDto(BaseModel):
    id: UUID
    callerId: UUID
    callerName: str
    callerPicture: Optional[str] = None
    calleeId: UUID
    calleeName: str
    calleePicture: Optional[str] = None
    type: str
    status: str
    durationSeconds: Optional[int] = None
    createdAt: datetime
