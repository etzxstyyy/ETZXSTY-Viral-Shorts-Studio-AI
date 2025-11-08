import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Phase, Sender, Message, ConversationState, Option } from './types';
import * as geminiService from './services/geminiService';
import ChatMessage from './components/ChatMessage';
import OptionButton from './components/OptionButton';
import PaperAirplaneIcon from './components/icons/PaperAirplaneIcon';

const FOOTAGE_OPTIONS: Option[] = [
    { name: 'Stock clips compilation', reasoning: 'High-quality, readily available footage on any topic.', viralityScore: 82 },
    { name: 'Found viral clips', reasoning: 'Leverages already proven viral content for high engagement.', viralityScore: 91 },
    { name: 'Footage I will record myself', reasoning: 'Offers unique, authentic content that builds a personal brand.', viralityScore: 78 },
    { name: 'AI-generated video', reasoning: 'Creates stunning, otherworldly visuals that are highly shareable.', viralityScore: 94 },
    { name: 'Slides / text-only edit', reasoning: 'Simple to produce, focuses entirely on the message.', viralityScore: 65 },
];

const LENGTH_OPTIONS: Option[] = [
    { name: '20s', reasoning: 'Ultra-fast, optimized for maximum retention.', viralityScore: 90 },
    { name: '30s', reasoning: 'A good balance of storytelling and pace.', viralityScore: 88 },
    { name: '45s', reasoning: 'Allows for more depth and a stronger narrative.', viralityScore: 85 },
    { name: '60s', reasoning: 'Maximum length, best for detailed explanations.', viralityScore: 82 },
]

const initialConversationState: ConversationState = {
    step: Phase.FOOTAGE,
    visualType: null,
    topic: null,
    scriptLength: null,
    emotionalIntent: null,
    narratorStyle: null,
    finalImpact: null,
};

const App: React.FC = () => {
    const [messages, setMessages] = useState<Message[]>([]);
    const [conversationState, setConversationState] = useState<ConversationState>(initialConversationState);
    const [isLoading, setIsLoading] = useState(false);
    const [userInput, setUserInput] = useState('');
    const chatEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, isLoading]);

    const addMessage = (sender: Sender, content: React.ReactNode) => {
        setMessages(prev => [...prev, { id: `${Date.now()}-${Math.random()}`, sender, content }]);
    };
    
    const startNewProject = useCallback(() => {
        setMessages([]);
        setConversationState(initialConversationState);
    }, []);

    const processStep = useCallback(async (state: ConversationState) => {
        setIsLoading(true);
        let options: Option[] = [];

        switch (state.step) {
            case Phase.FOOTAGE:
                addMessage(Sender.BOT, "Welcome back ETZXSTY. Let’s create your next viral Short. What type of visual footage will this script be matched with?");
                addMessage(Sender.BOT, <OptionsDisplay options={FOOTAGE_OPTIONS} onSelect={handleSelection} />);
                break;

            case Phase.TOPIC:
                addMessage(Sender.BOT, "Great. What is the topic of the video?");
                options = await geminiService.getOptionsForPhase(Phase.TOPIC, state);
                addMessage(Sender.BOT, <OptionsDisplay options={options} onSelect={handleSelection} />);
                break;
            
            case Phase.LENGTH:
                addMessage(Sender.BOT, "How long should the script be?");
                addMessage(Sender.BOT, <OptionsDisplay options={LENGTH_OPTIONS} onSelect={handleSelection} />);
                break;

            case Phase.EMOTION:
                addMessage(Sender.BOT, "What main emotion should the viewer feel?");
                options = await geminiService.getOptionsForPhase(Phase.EMOTION, state);
                addMessage(Sender.BOT, <OptionsDisplay options={options} onSelect={handleSelection} />);
                break;
            
            case Phase.NARRATOR:
                addMessage(Sender.BOT, "Which narrator voice should deliver the script?");
                options = await geminiService.getOptionsForPhase(Phase.NARRATOR, state);
                addMessage(Sender.BOT, <OptionsDisplay options={options} onSelect={handleSelection} />);
                break;

            case Phase.OUTCOME:
                addMessage(Sender.BOT, "What should the viewer feel at the *very end*?");
                options = await geminiService.getOptionsForPhase(Phase.OUTCOME, state);
                addMessage(Sender.BOT, <OptionsDisplay options={options} onSelect={handleSelection} />);
                break;

            case Phase.CONFIRMATION:
                const summary = (
                  <div className="space-y-1 text-gray-300">
                    <p className="font-bold text-lg mb-2">Here's the final concept:</p>
                    <p><strong>Visuals:</strong> {state.visualType}</p>
                    <p><strong>Topic:</strong> {state.topic}</p>
                    <p><strong>Length:</strong> {state.scriptLength}</p>                    
                    <p><strong>Emotion:</strong> {state.emotionalIntent}</p>
                    <p><strong>Narrator:</strong> {state.narratorStyle}</p>
                    <p><strong>Final Impact:</strong> {state.finalImpact}</p>
                    <p className="mt-3">Please confirm: Should I generate your script now?</p>
                  </div>
                );
                addMessage(Sender.BOT, summary);
                addMessage(Sender.BOT, <ConfirmationDisplay onConfirm={handleConfirmation} />);
                break;
            
            case Phase.SCRIPT:
                 addMessage(Sender.BOT, "Excellent choices. Generating a script for you now... 🎬");
                 const script = await geminiService.generateScript(state);
                 addMessage(Sender.BOT, script);
                 setConversationState(prev => ({...prev, step: Phase.ADDONS}));
                 break;
            
            case Phase.ADDONS:
                addMessage(Sender.BOT, "Script complete! How about some extra creative suggestions?");
                const addons = await geminiService.generateAddons(state);
                addMessage(Sender.BOT, addons);
                setConversationState(prev => ({...prev, step: Phase.COMPLETE}));
                break;
            
            case Phase.COMPLETE:
                 addMessage(Sender.BOT, "Your viral short concept is ready! Type 'restart' to begin a new project.");
                 break;
        }

        setIsLoading(false);
    }, []);
    
    useEffect(() => {
        if(messages.length === 0) {
            processStep(conversationState);
        }
    }, [messages.length, processStep, conversationState]);
    
     useEffect(() => {
        // This effect triggers the next step after a selection is made and the step changes.
        const selectionsCount = Object.values(conversationState).filter(v => typeof v === 'string').length;
        if (conversationState.step > Phase.FOOTAGE && conversationState.step <= Phase.COMPLETE && conversationState.step > selectionsCount) {
             processStep(conversationState);
        }
    }, [conversationState, processStep]);


    const handleSelection = (selectionName: string) => {
        addMessage(Sender.USER, selectionName);

        setConversationState(prev => {
            const newState = { ...prev };
            switch (prev.step) {
                case Phase.FOOTAGE: newState.visualType = selectionName; break;
                case Phase.TOPIC: newState.topic = selectionName; break;
                case Phase.LENGTH: newState.scriptLength = selectionName; break;
                case Phase.EMOTION: newState.emotionalIntent = selectionName; break;
                case Phase.NARRATOR: newState.narratorStyle = selectionName; break;
                case Phase.OUTCOME: newState.finalImpact = selectionName; break;
            }
            newState.step = prev.step + 1;
            return newState;
        });
    };

    const handleConfirmation = (confirm: boolean) => {
        if (confirm) {
            addMessage(Sender.USER, "Yes, generate the script!");
            setConversationState(prev => ({ ...prev, step: Phase.SCRIPT }));
        } else {
            addMessage(Sender.USER, "No, let's restart.");
            startNewProject();
        }
    };
    
    const handleSendMessage = (e: React.FormEvent) => {
        e.preventDefault();
        const trimmedInput = userInput.trim();
        if (!trimmedInput || isLoading) return;

        if (trimmedInput.toLowerCase() === 'restart') {
            startNewProject();
            setUserInput('');
            return;
        }
        
        // Treat any text input as a custom selection for the current step
        handleSelection(trimmedInput);
        setUserInput('');
    };
    
    const OptionsDisplay: React.FC<{ options: Option[], onSelect: (name: string) => void }> = ({ options, onSelect }) => (
        <div className="space-y-2">
            {options.map((opt, index) => (
                <OptionButton key={index} option={opt} onClick={onSelect} />
            ))}
            <button
                onClick={() => addMessage(Sender.BOT, "Please type your custom choice in the input field below and press send.")}
                className="w-full text-left p-3 bg-gray-900 border border-dashed border-gray-600 rounded-lg hover:bg-gray-800 transition-all duration-200"
            >
                <span className="font-semibold text-gray-400">Custom: Please specify</span>
            </button>
        </div>
    );
    
    const ConfirmationDisplay: React.FC<{onConfirm: (confirm: boolean) => void}> = ({ onConfirm }) => (
        <div className="flex gap-2">
            <button onClick={() => onConfirm(true)} className="px-4 py-2 bg-green-600 hover:bg-green-500 rounded-lg transition-colors">Yes</button>
            <button onClick={() => onConfirm(false)} className="px-4 py-2 bg-red-600 hover:bg-red-500 rounded-lg transition-colors">No, restart</button>
        </div>
    );

    const isInputDisabled = isLoading || [Phase.CONFIRMATION, Phase.SCRIPT, Phase.ADDONS, Phase.COMPLETE].includes(conversationState.step);

    return (
        <div className="flex flex-col h-screen bg-gray-900 font-sans">
            <header className="p-4 border-b border-gray-700 shadow-lg bg-gray-800/50 backdrop-blur-sm">
                <h1 className="text-xl font-bold text-center text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-400">
                    ETZXSTY Viral-Shorts Studio AI
                </h1>
            </header>

            <main className="flex-1 overflow-y-auto p-4">
                <div className="max-w-3xl mx-auto">
                    {messages.map((msg) => (
                        <ChatMessage key={msg.id} message={msg} />
                    ))}
                    {isLoading && (
                        <div className="flex items-start gap-3 my-4">
                             <div className="flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center bg-indigo-500">🤖</div>
                             <div className="p-4 rounded-lg bg-gray-800 rounded-tl-none">
                                <div className="flex items-center space-x-2">
                                    <div className="w-2 h-2 bg-indigo-300 rounded-full animate-pulse"></div>
                                    <div className="w-2 h-2 bg-indigo-300 rounded-full animate-pulse" style={{ animationDelay: '0.2s' }}></div>
                                    <div className="w-2 h-2 bg-indigo-300 rounded-full animate-pulse" style={{ animationDelay: '0.4s' }}></div>
                                    <span className="text-sm text-gray-400">AI is thinking...</span>
                                </div>
                            </div>
                        </div>
                    )}
                    <div ref={chatEndRef} />
                </div>
            </main>

            <footer className="p-4 bg-gray-900 border-t border-gray-800">
                <form onSubmit={handleSendMessage} className="max-w-3xl mx-auto">
                    <div className="flex items-center bg-gray-800 border border-gray-700 rounded-full p-2 focus-within:ring-2 focus-within:ring-indigo-500 transition-shadow duration-200">
                        <input
                            type="text"
                            value={userInput}
                            onChange={(e) => setUserInput(e.target.value)}
                            placeholder="Type your custom choice or 'restart'..."
                            className="flex-1 bg-transparent text-white px-4 focus:outline-none placeholder-gray-500"
                            disabled={isInputDisabled}
                        />
                        <button
                            type="submit"
                            disabled={isInputDisabled || !userInput.trim()}
                            className="bg-indigo-600 text-white rounded-full p-2 hover:bg-indigo-500 disabled:bg-gray-600 disabled:cursor-not-allowed transition-colors duration-200"
                        >
                            <PaperAirplaneIcon className="w-5 h-5" />
                        </button>
                    </div>
                </form>
            </footer>
        </div>
    );
};

export default App;
