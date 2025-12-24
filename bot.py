import os
import asyncio
from dotenv import load_dotenv
from aiogram import Bot, Dispatcher, types
from aiogram.filters import Command
from aiogram.types import WebAppInfo, KeyboardButton
from aiogram.utils.keyboard import ReplyKeyboardBuilder

load_dotenv()

BOT_TOKEN = os.getenv('BOT_TOKEN')
WEBAPP_URL = os.getenv('WEBAPP_URL')

bot = Bot(token=BOT_TOKEN)
dp = Dispatcher()

@dp.message(Command("start"))
async def start_handler(message: types.Message):
    builder = ReplyKeyboardBuilder()
    builder.add(KeyboardButton(
        text="Открыть приложение",
        web_app=WebAppInfo(url=WEBAPP_URL)
    ))
    
    await message.answer(
        "Добро пожаловать! Нажмите кнопку, чтобы открыть приложение.",
        reply_markup=builder.as_markup(resize_keyboard=True)
    )

async def main():
    await dp.start_polling(bot)
    
if __name__ == '__main__':
    asyncio.run(main())

