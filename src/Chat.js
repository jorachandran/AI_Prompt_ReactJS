import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import "./App.css";

export default function Chat() {
  // --- SESSION & USER STATE ---
  const [user, setUser] = useState(null);
  const navigate = useNavigate();
  
  // --- CHAT STATE ---
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [historyList, setHistoryList] = useState([]); 
  const [currentChatId, setCurrentChatId] = useState(Date.now().toString());

  // --- UI STATE ---
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  
  const abortControllerRef = useRef(null);
  const chatEndRef = useRef(null);

  // 1. Check Session on Load
  useEffect(() => {
    const savedUser = localStorage.getItem("loggedUser");
    if (!savedUser) {
      navigate("/login"); // Secure the route
    } else {
      const parsedUser = JSON.parse(savedUser);
      setUser(parsedUser);
      fetchHistoryList(parsedUser.id);
    }
  }, [navigate]);

  const scrollToBottom = () => chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  useEffect(scrollToBottom, [messages]);

  const toggleProfile = () => setIsProfileOpen(!isProfileOpen);

  const handleLogout = () => {
  // 1. Clear the local storage session
  localStorage.removeItem("loggedUser");
  
  // 2. Redirect to "/" which is now your Login form
  navigate("/", { replace: true }); 
};

  const stopGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      setIsTyping(false);
    }
  };

  // --- API CALLS ---

  const fetchHistoryList = (userId) => {
    if (!userId) return;
    fetch(`http://localhost:8080/api/chat/history/list/${userId}`)
      .then(res => res.json())
      .then(data => {
        const sortedData = data.sort((a, b) => b.id - a.id);
        setHistoryList(sortedData);
      })
      .catch(err => console.error("Error fetching history:", err));
  };

  // Auto-save logic
  useEffect(() => {
    if (messages.length > 0 && user) {
      const saveChat = async () => {
        try {
          const firstUserMsg = messages.find(m => m.role === 'user');
          const displayTitle = firstUserMsg 
            ? firstUserMsg.text.substring(0, 35) + (firstUserMsg.text.length > 35 ? "..." : "")
            : "New Chat";

          await fetch("http://localhost:8080/api/chat/history/save", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ 
              id: currentChatId, 
              userId: user.id, // Associate chat with logged-in user
              messages: messages,
              title: displayTitle 
            })
          });
          
          fetchHistoryList(user.id); 
        } catch (err) {
          console.error("Failed to save history:", err);
        }
      };

      const timeoutId = setTimeout(saveChat, 2000); 
      return () => clearTimeout(timeoutId);
    }
  }, [messages, currentChatId, user]);

const loadChat = async (id) => {
  if (!user) return;
  try {
    // Note: We added user.id to the URL to match the folder structure
    const res = await fetch(`http://localhost:8080/api/chat/history/${user.id}/${id}`);
    const data = await res.json();
    setMessages(data.messages || []);
    setCurrentChatId(id);
  } catch (err) {
    console.error("Error loading chat:", err);
  }
};

  const startNewChat = () => {
    setMessages([]);
    setCurrentChatId(Date.now().toString());
  };

  const sendMessage = async () => {
    if (!input.trim() || isTyping) return;

    setIsTyping(true);
    abortControllerRef.current = new AbortController();
    
    const userMsg = { role: "user", text: input };
    setMessages(prev => [...prev, userMsg, { role: "bot", text: "" }]);
    const currentInput = input;
    setInput("");

    try {
      const res = await fetch("http://localhost:8080/api/chat/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: abortControllerRef.current.signal,
        body: JSON.stringify({ model: "llama3:latest", prompt: currentInput })
      });

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let unfinishedLine = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = (unfinishedLine + chunk).split("\n");
        unfinishedLine = lines.pop() || "";

        for (let line of lines) {
          const cleanLine = line.replace(/^data:/, "").trim();
          if (!cleanLine) continue;

          try {
            const json = JSON.parse(cleanLine);
            if (json.response) {
              setMessages(prev => {
                const newMessages = [...prev];
                const lastIndex = newMessages.length - 1;
                newMessages[lastIndex] = {
                  ...newMessages[lastIndex],
                  text: newMessages[lastIndex].text + json.response
                };
                return newMessages;
              });
            }
          } catch (e) {}
        }
      }
    } catch (err) {
      if (err.name !== 'AbortError') console.error(err);
    } finally {
      setIsTyping(false);
    }
  };

  // --- COMPONENTS ---

  const CodeBlock = ({ inline, className, children, ...props }) => {
    const [copied, setCopied] = useState(false);
    const match = /language-(\w+)/.exec(className || '');
    const codeText = String(children).replace(/\n$/, '');

    const copyToClipboard = () => {
      navigator.clipboard.writeText(codeText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    };

    if (inline) return <code className={className} {...props}>{children}</code>;

    return (
      <div className="code-section">
        <div className="code-header">
          <span>{match ? match[1] : "code"}</span>
          <button onClick={copyToClipboard} className={`copy-btn ${copied ? 'success' : ''}`}>
            {copied ? "✓ Copied!" : "Copy code"}
          </button>
        </div>
        <pre><code className={className} {...props}>{children}</code></pre>
      </div>
    );
  };

  return (
    <div className="chat-theme-wrapper">
      <div className="main-layout">
        <aside className="sidebar">
          <button className="new-chat" onClick={startNewChat}>+ New Chat</button>
          
          <div className="history-list">
            <p className="section-title">Recent</p>
            {/* historyList mapping logic remains same */}
            {/* Add this logic below */}
              {historyList.map((chat) => (
                <div 
                  key={chat.id} 
                  className={`history-item ${currentChatId === chat.id ? 'active' : ''}`}
                  onClick={() => loadChat(chat.id)}
                >
                  <span className="chat-icon">💬</span>
                  <span className="chat-title">{chat.title}</span>
                </div>
              ))}
          </div>
          
          <div className="profile-section">
            <div className="avatar">{user?.name?.substring(0,2).toUpperCase() || "JD"}</div>
            <div className="profile-info">
              <p className="username">{user?.name || "Loading..."}</p>
              {/* Removed status/role line here */}
            </div>
          </div>
        </aside>

        <main className="chat-area">
          <header className="chat-header">
            <h2>ShanRav <span className="model-badge">( AI Prompt Open source )</span></h2>

            <div className="header-profile-container">
              <div className="header-avatar" onClick={toggleProfile}>
                {user?.name?.substring(0,2).toUpperCase() || "JD"}
              </div>
              
              {isProfileOpen && (
                <div className="profile-popup">
                  <button className="close-popup-btn" onClick={() => setIsProfileOpen(false)}>
                    &times;
                  </button>
                  <div className="popup-header">
                    <div className="avatar">{user?.name?.substring(0,2).toUpperCase() || "JD"}</div>
                    <div className="profile-info">
                      <p className="username">{user?.name}</p>
                      <p className="status">{user?.email}</p>
                    </div>
                  </div>
                  <hr />
                  {/* <button className="popup-btn">Add Account</button> */}
                  <button className="popup-btn logout" onClick={handleLogout}>Logout</button>
                </div>
              )}
            </div>
          </header>

          <div className="message-container">
            {messages.length === 0 && <div className="welcome">How can I help you today, {user?.name}?</div>}
            {messages.map((m, i) => (
                <div key={i} className={`message-row ${m.role}`}>
                    <div className="avatar-icon">{m.role === 'user' ? '👤' : '✨'}</div>
                    <div className="message-content">
                    <ReactMarkdown components={{ code: CodeBlock }}>
                        {m.text}
                    </ReactMarkdown>
                    </div>
                </div>
            ))}
            <div ref={chatEndRef} />
          </div>

          <div className="input-wrapper">
            <div className="input-container">
              <input 
                value={input} 
                onChange={e => setInput(e.target.value)} 
                onKeyDown={e => e.key === "Enter" && sendMessage()} 
                placeholder="Message Gemini..."
              />
              {isTyping ? (
                <button className="stop-btn" onClick={stopGeneration}>■</button>
              ) : (
                <button className="send-btn" onClick={sendMessage}>▲</button>
              )}
            </div>
            <p className="footer-note">ShanRav can make mistakes. Check important info.</p>
          </div>
        </main>
      </div>
    </div>
  );
}