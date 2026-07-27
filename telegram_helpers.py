import logging
from aiogram.types import CallbackQuery, InputMediaPhoto
from aiogram.exceptions import TelegramBadRequest

logger = logging.getLogger("GamingStoreBot")

async def safe_edit_or_send(
    callback: CallbackQuery,
    text: str,
    reply_markup=None,
    parse_mode: str = "HTML",
    disable_web_page_preview: bool = True
):
    """
    Safely updates a callback query message with text.
    Handles text messages, photo messages, and TelegramBadRequest errors gracefully.
    """
    try:
        await callback.answer()
    except Exception:
        pass

    msg = callback.message
    if not msg:
        return

    # If the message contains a photo or media, delete it and send a clean text message
    if msg.photo or msg.video or msg.document:
        try:
            await msg.delete()
        except Exception as e:
            logger.debug(f"Could not delete media message: {e}")
        try:
            return await msg.answer(
                text=text,
                reply_markup=reply_markup,
                parse_mode=parse_mode,
                disable_web_page_preview=disable_web_page_preview
            )
        except Exception as e:
            logger.error(f"Error sending replacement message: {e}")
            return None

    # For standard text messages
    try:
        return await msg.edit_text(
            text=text,
            reply_markup=reply_markup,
            parse_mode=parse_mode,
            disable_web_page_preview=disable_web_page_preview
        )
    except TelegramBadRequest as e:
        err_str = str(e).lower()
        if "message is not modified" in err_str:
            return msg
        try:
            await msg.delete()
        except Exception:
            pass
        return await msg.answer(
            text=text,
            reply_markup=reply_markup,
            parse_mode=parse_mode,
            disable_web_page_preview=disable_web_page_preview
        )
    except Exception as e:
        logger.error(f"Unexpected error in safe_edit_or_send: {e}")
        try:
            return await msg.answer(
                text=text,
                reply_markup=reply_markup,
                parse_mode=parse_mode,
                disable_web_page_preview=disable_web_page_preview
            )
        except Exception:
            return None


async def safe_edit_or_send_photo(
    callback: CallbackQuery,
    photo: str,
    caption: str,
    reply_markup=None,
    parse_mode: str = "HTML"
):
    """
    Safely edits or sends a photo message with caption and reply markup.
    Uses edit_media when existing message is a photo, otherwise deletes and sends a photo.
    """
    try:
        await callback.answer()
    except Exception:
        pass

    msg = callback.message
    if not msg:
        return

    # If message already has photo, try edit_media first
    if msg.photo:
        try:
            media = InputMediaPhoto(media=photo, caption=caption, parse_mode=parse_mode)
            return await msg.edit_media(media=media, reply_markup=reply_markup)
        except TelegramBadRequest as e:
            err_str = str(e).lower()
            if "message is not modified" in err_str:
                return msg
            logger.debug(f"edit_media failed: {e}, falling back to delete & answer_photo")
        except Exception as e:
            logger.debug(f"edit_media error: {e}")

    # Fallback: delete current message and send answer_photo
    try:
        await msg.delete()
    except Exception:
        pass

    try:
        return await msg.answer_photo(
            photo=photo,
            caption=caption,
            reply_markup=reply_markup,
            parse_mode=parse_mode
        )
    except Exception as e:
        logger.error(f"Error in answer_photo fallback: {e}")
        # If photo fails (e.g. bad URL or file_id), fallback to text message
        return await msg.answer(
            text=caption,
            reply_markup=reply_markup,
            parse_mode=parse_mode
        )

