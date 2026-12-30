'use client';

import { type Attachment, ATTACHMENT_LIMITS } from '@cove/shared-types';
import { useCallback, useMemo, useState } from 'react';
import {
  attachmentAdded,
  attachmentFailed,
  attachmentRemoved,
  attachmentsCleared,
  attachmentUploaded,
  selectPendingAttachments,
} from '@/lib/store/chat-slice';
import { isImage, UploadStatus } from '@/lib/attachments';
import { coveApi } from '@/lib/store/cove-api';
import { useAppDispatch, useAppSelector } from '@/lib/store/store';

const MEGABYTE = 1024 * 1024;

/** Why a file can't be attached, or null if it can. */
function problemWith(file: File): string | null {
  if (!(ATTACHMENT_LIMITS.types as readonly string[]).includes(file.type)) {
    return `“${file.name}” can't be attached. Attach an image, a PDF or a text file.`;
  }
  if (file.size > ATTACHMENT_LIMITS.maxBytes) {
    return `“${file.name}” is too large. Files can be up to ${ATTACHMENT_LIMITS.maxBytes / MEGABYTE} MB.`;
  }
  return null;
}

let nextLocalId = 1;

/**
 * Files in the composer for one conversation (or NEW_CONVERSATION). Each one
 * uploads as soon as it's added; `ready` are the uploaded ones to send.
 */
export function useAttachments(key: string) {
  const pending = useAppSelector((state) =>
    selectPendingAttachments(state, key),
  );
  const dispatch = useAppDispatch();
  const [upload] = coveApi.useUploadAttachmentMutation();
  /** Why the last files added couldn't all be attached. */
  const [error, setError] = useState<string | null>(null);

  const add = useCallback(
    (files: readonly File[]) => {
      const room = ATTACHMENT_LIMITS.maxFiles - pending.length;
      const problems: string[] = [];
      if (files.length > room) {
        problems.push(
          `You can attach up to ${ATTACHMENT_LIMITS.maxFiles} files to a message.`,
        );
      }
      for (const file of files.slice(0, Math.max(room, 0))) {
        const problem = problemWith(file);
        if (problem) {
          problems.push(problem);
          continue;
        }
        const localId = `local-${nextLocalId++}`;
        dispatch(
          attachmentAdded({
            key,
            pending: {
              localId,
              name: file.name,
              type: file.type,
              size: file.size,
              previewUrl: isImage(file.type) ? URL.createObjectURL(file) : null,
              status: UploadStatus.Uploading,
            },
          }),
        );
        upload(file)
          .unwrap()
          .then(
            (attachment) =>
              dispatch(attachmentUploaded({ key, localId, attachment })),
            () =>
              dispatch(
                attachmentFailed({
                  key,
                  localId,
                  error: "Couldn't upload",
                }),
              ),
          );
      }
      setError(problems.length > 0 ? problems.join(' ') : null);
    },
    [dispatch, key, pending.length, upload],
  );

  const remove = useCallback(
    (localId: string) => {
      const previewUrl = pending.find((p) => p.localId === localId)?.previewUrl;
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      dispatch(attachmentRemoved({ key, localId }));
      setError(null);
    },
    [dispatch, key, pending],
  );

  /** After sending: the files now belong to the message. */
  const clear = useCallback(() => {
    for (const { previewUrl } of pending) {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    }
    dispatch(attachmentsCleared(key));
    setError(null);
  }, [dispatch, key, pending]);

  /** What the composer shows for each file. */
  const items = useMemo(
    () =>
      pending.map(({ localId, name, size, previewUrl, status, error }) => ({
        id: localId,
        name,
        size,
        previewUrl,
        status,
        error,
      })),
    [pending],
  );

  const ready = useMemo(
    () =>
      pending.flatMap(({ attachment }): Attachment[] =>
        attachment ? [attachment] : [],
      ),
    [pending],
  );

  return {
    pending,
    items,
    ready,
    /** True while any file is still uploading or failed: sending waits. */
    blocking: pending.some(({ status }) => status !== UploadStatus.Ready),
    error,
    add,
    remove,
    clear,
  };
}
