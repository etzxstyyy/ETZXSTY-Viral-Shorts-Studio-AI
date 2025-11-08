
import React from 'react';
import { Message, Sender } from '../types';

interface ChatMessageProps {
  message: Message;
}

const SimpleMarkdown: React.FC<{ text: string }> = ({ text }) => {
    const formattedText = text
        .replace(/## (.*)/g, '<h2 class="text-xl font-bold mt-4 mb-2">$1</h2>')
        .replace(/### (.*)/g, '<h3 class="text-lg font-semibold mt-3 mb-1">$1</h3>')
        .replace(/\- (.*?):/g, '<li class="list-none"><span class="font-bold">$1:</span>')
        .replace(/\n/g, '<br />');

    return <div dangerouslySetInnerHTML={{ __html: formattedText }} />;
}

const ChatMessage: React.FC<ChatMessageProps> = ({ message }) => {
  const isBot = message.sender === Sender.BOT;

  return (
    <div className={`flex items-start gap-3 my-4 ${isBot ? '' : 'flex-row-reverse'}`}>
      <div className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center ${isBot ? 'bg-indigo-500' : 'bg-gray-600'}`}>
        {isBot ? '🤖' : '👤'}
      </div>
      <div className={`p-4 rounded-lg max-w-lg ${isBot ? 'bg-gray-800 rounded-tl-none' : 'bg-indigo-700 rounded-tr-none'}`}>
        {typeof message.content === 'string' ? (
          <div className="prose prose-invert prose-sm text-gray-300">
            <SimpleMarkdown text={message.content} />
          </div>
        ) : (
          message.content
        )}
      </div>
    </div>
  );
};

export default ChatMessage;
