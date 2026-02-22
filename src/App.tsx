import React, { useState, useRef } from 'react';
import { LucideCopy, LucideClipboardPaste, LucideCheck, LucideMessageCircle, LucideGlobe, LucideSearch, LucideSend } from 'lucide-react';

export default function App() {
  const [clipboard, setClipboard] = useState('');
  const [orbState, setOrbState] = useState({
    visible: false,
    x: 0,
    y: 0,
    scale: 0,
    opacity: 0,
    animate: false,
    duration: 0,
    isDragging: false,
    isHoveringTarget: false,
  });
  const [currentScreen, setCurrentScreen] = useState('home');
  const [toast, setToast] = useState('');

  const [copyMenu, setCopyMenu] = useState(null);
  const [messageInput, setMessageInput] = useState('');
  const [messages, setMessages] = useState([
    { id: 1, text: 'さっきの記事の引用、お願いできますか？', sender: 'other' }
  ]);

  const [swipeState, setSwipeState] = useState({ isSwiping: false, startY: 0, deltaY: 0 });

  const phoneRef = useRef(null);
  const inputAreaRef = useRef(null);
  
  const DOCK_POS = { x: 16, y: 16 };

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2000);
  };

  const handleContainerClick = () => {
    setCopyMenu(null);
  };

  const handleSendMessage = () => {
    if (!messageInput.trim()) return;
    setMessages(prev => [...prev, { id: Date.now(), text: messageInput, sender: 'me' }]);
    setMessageInput('');
  };

  // --- Copy Actions ---
  const handleTextTap = (e, text) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    const phoneRect = phoneRef.current.getBoundingClientRect();
    const x = rect.left - phoneRect.left + rect.width / 2;
    const y = rect.top - phoneRect.top - 40;
    
    setCopyMenu({ x, y, text, sourceX: x, sourceY: rect.top - phoneRect.top + rect.height / 2 });
  };

  const handleCopy = (e) => {
    e.stopPropagation();
    if (!copyMenu) return;

    const { text, sourceX, sourceY } = copyMenu;
    setClipboard(text);
    setCopyMenu(null);

    setOrbState({
      visible: true,
      x: sourceX,
      y: sourceY,
      scale: 0.1,
      opacity: 0,
      animate: false,
      duration: 0,
      isDragging: false,
      isHoveringTarget: false,
    });

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        // 出現時は少し柔らかく弾けるように
        setOrbState(prev => ({ ...prev, scale: 1.5, opacity: 1, animate: true, duration: 400 }));

        setTimeout(() => {
          setOrbState(prev => ({
            ...prev,
            x: DOCK_POS.x,
            y: DOCK_POS.y,
            scale: 0.15,
            // 移動を少しゆっくりにして「スライム」のような粘り気を出す
            duration: 800,
          }));
        }, 300);
      });
    });
    showToast('コピーしました');
  };

  // --- Drag and Drop Actions ---
  const handleOrbPointerDown = (e) => {
    if (!orbState.visible) return;
    e.preventDefault();
    e.stopPropagation();

    setOrbState(prev => ({
      ...prev,
      isDragging: true,
      animate: true,
      duration: 150,
      scale: 0.8,
    }));
  };

  const handlePointerMove = (e) => {
    if (!orbState.isDragging) return;
    
    const clientX = e.clientX || (e.touches && e.touches[0].clientX);
    const clientY = e.clientY || (e.touches && e.touches[0].clientY);
    
    if (!clientX || !clientY || !phoneRef.current) return;

    const phoneRect = phoneRef.current.getBoundingClientRect();
    const yOffset = 30; 
    
    const localX = clientX - phoneRect.left;
    const localY = clientY - phoneRect.top - yOffset;

    let isHovering = false;
    if (currentScreen === 'message' && inputAreaRef.current) {
      const inputRect = inputAreaRef.current.getBoundingClientRect();
      
      // ドロップ判定を実際の入力欄より大幅に広く拡張（ファットフィンガー対策）
      // 上下に60px、左右に40pxずつ余裕を持たせる
      const paddingX = 40;
      const paddingY = 60;
      
      if (
        clientX >= (inputRect.left - paddingX) &&
        clientX <= (inputRect.right + paddingX) &&
        clientY >= (inputRect.top - paddingY) &&
        clientY <= (inputRect.bottom + paddingY)
      ) {
        isHovering = true;
      }
    }

    setOrbState(prev => ({
      ...prev,
      x: localX,
      y: localY,
      isHoveringTarget: isHovering,
      animate: false,
    }));
  };

  const handlePointerUp = () => {
    if (!orbState.isDragging) return;

    if (orbState.isHoveringTarget) {
      setOrbState(prev => ({
        ...prev,
        isDragging: false,
        isHoveringTarget: false,
        animate: true,
        duration: 200,
        scale: 0,
        opacity: 0,
      }));

      setTimeout(() => {
        setMessageInput(prev => prev + (prev ? '\n' : '') + clipboard);
        setClipboard('');
        setOrbState(prev => ({ ...prev, visible: false }));
        showToast('ペーストしました');
      }, 200);

    } else {
      setOrbState(prev => ({
        ...prev,
        isDragging: false,
        isHoveringTarget: false,
        animate: true,
        // キャンセル時の戻りも少しねっとりさせる
        duration: 600,
        x: DOCK_POS.x,
        y: DOCK_POS.y,
        scale: 0.15,
      }));
    }
  };

  // --- Home Swipe Actions ---
  const handleHomePointerDown = (e) => {
    if (currentScreen === 'home') return; 
    const clientY = e.clientY || (e.touches && e.touches[0].clientY);
    setSwipeState({ isSwiping: true, startY: clientY, deltaY: 0 });
    if (e.target.setPointerCapture) {
      e.target.setPointerCapture(e.pointerId);
    }
  };

  const handleHomePointerMove = (e) => {
    if (!swipeState.isSwiping) return;
    const clientY = e.clientY || (e.touches && e.touches[0].clientY);
    if (!clientY) return;

    const deltaY = clientY - swipeState.startY;
    setSwipeState(prev => ({ ...prev, deltaY }));
  };

  const handleHomePointerUp = () => {
    if (swipeState.deltaY < -60) {
      setCurrentScreen('home');
    }
    setSwipeState({ isSwiping: false, startY: 0, deltaY: 0 });
  };

  // --- App Animation Styles ---
  const getAppStyle = (screenName) => {
    if (currentScreen === screenName && swipeState.isSwiping && swipeState.deltaY < 0) {
      const progress = Math.min(Math.abs(swipeState.deltaY) / 500, 1);
      const scale = 1 - progress * 0.2;
      const translateY = swipeState.deltaY;
      return {
        transform: `translateY(${translateY}px) scale(${scale})`,
        borderRadius: `${progress * 48}px`,
        transition: 'none',
        boxShadow: '0 20px 40px rgba(0,0,0,0.4)',
        zIndex: 50,
        pointerEvents: 'none',
      };
    }

    if (currentScreen === screenName) {
      return {
        transform: 'translateY(0) scale(1)',
        opacity: 1,
        borderRadius: '0px',
        transition: 'all 350ms cubic-bezier(0.34, 1.56, 0.64, 1)',
        zIndex: 10,
        pointerEvents: 'auto',
      };
    }

    const origin = screenName === 'browser' ? '16% 21%' : '39% 21%';
    return {
      transform: 'scale(0.1)',
      opacity: 0,
      borderRadius: '100px',
      transformOrigin: origin,
      transition: 'all 350ms cubic-bezier(0.34, 1.56, 0.64, 1)',
      zIndex: 0,
      pointerEvents: 'none',
    };
  };

  const getHomeSwipeStyle = () => {
    if (currentScreen !== 'home' && swipeState.isSwiping && swipeState.deltaY < 0) {
      const progress = Math.min(Math.abs(swipeState.deltaY) / 500, 1);
      return {
        transform: `scale(${0.95 + progress * 0.05})`,
        opacity: progress,
        transition: 'none',
      };
    }
    return {
      transition: 'all 350ms cubic-bezier(0.34, 1.56, 0.64, 1)',
    };
  };

  const AppHomeIndicator = () => (
    <div className="absolute bottom-3 w-full flex justify-center pointer-events-none z-[100]">
      <div className={`w-32 h-1 rounded-full transition-colors ${swipeState.isSwiping ? 'bg-gray-300' : 'bg-gray-400/80'}`} />
    </div>
  );

  return (
    <div 
      className="min-h-screen bg-neutral-900 flex items-center justify-center p-4 font-sans touch-none selection:bg-blue-500/30" 
      onClick={handleContainerClick}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
    >
      <div ref={phoneRef} className="relative w-full max-w-[300px] h-[600px] bg-black rounded-[2.5rem] shadow-2xl overflow-hidden border-[6px] border-zinc-800">
        
        <div className="absolute top-0 w-full h-7 z-50 flex justify-center pointer-events-none">
          <div className="w-[100px] h-5 bg-black rounded-b-[14px]"></div>
        </div>

        <div className="relative w-full h-full bg-zinc-900 overflow-hidden">
          
          <div 
            className={`absolute inset-0 ${currentScreen === 'home' ? 'scale-100 opacity-100' : 'scale-95 opacity-0 pointer-events-none'}`}
            style={getHomeSwipeStyle()}
          >
            <div className="w-full h-full bg-gradient-to-br from-slate-800 via-zinc-900 to-black p-5 pt-20">
              <div className="grid grid-cols-4 gap-3 mt-4">
                <div className="flex flex-col items-center gap-1">
                  <button onClick={() => setCurrentScreen('browser')} className="w-14 h-14 bg-white rounded-xl flex items-center justify-center shadow-lg active:scale-90 transition-transform">
                    <LucideGlobe size={28} className="text-blue-500" />
                  </button>
                  <span className="text-[10px] text-white font-medium shadow-sm">ブラウザ</span>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <button onClick={() => setCurrentScreen('message')} className="w-14 h-14 bg-green-500 rounded-xl flex items-center justify-center shadow-lg active:scale-90 transition-transform">
                    <LucideMessageCircle size={28} className="text-white" />
                  </button>
                  <span className="text-[10px] text-white font-medium shadow-sm">メッセージ</span>
                </div>
              </div>
            </div>
          </div>

          <div 
            className="absolute inset-0 bg-white overflow-hidden"
            style={getAppStyle('browser')}
          >
            <div className="pt-14 px-4 pb-3 bg-gray-50 border-b flex items-center gap-2">
              <div className="flex-1 bg-gray-200/60 rounded-full h-8 flex items-center px-3 text-gray-500 text-xs">
                <LucideSearch size={14} className="mr-2" />
                ux-design.com
              </div>
            </div>
            <div className="p-5 h-full overflow-y-auto pb-32">
              <h1 className="text-xl font-bold text-gray-900 mb-3">コピペの再定義</h1>
              <p className="text-xs text-gray-500 mb-4">テキストをタップしてコピー</p>
              <div className="space-y-3">
                <p className="text-gray-800 text-sm leading-relaxed cursor-pointer hover:bg-blue-50/50 p-2 rounded-lg transition-colors" onClick={(e) => handleTextTap(e, "これまでのコピペは、見えない領域にデータが隠れるため不安を感じる体験でした。")}>
                  これまでのコピペは、見えない領域にデータが隠れるため不安を感じる体験でした。
                </p>
                <p className="text-gray-800 text-sm leading-relaxed cursor-pointer hover:bg-blue-50/50 p-2 rounded-lg transition-colors" onClick={(e) => handleTextTap(e, "左上の極小の玉を指で掴んで、入力欄に直接落としてみてください。")}>
                  左上の極小の玉を指で掴んで、入力欄に直接落としてみてください。
                </p>
              </div>
            </div>
            <AppHomeIndicator />
          </div>

          <div 
            className="absolute inset-0 bg-zinc-50 overflow-hidden"
            style={getAppStyle('message')}
          >
            <div className="pt-12 px-4 pb-3 bg-white border-b border-gray-200 flex items-center justify-center shadow-sm">
              <span className="text-sm font-semibold text-gray-900">チームチャット</span>
            </div>
            <div className="p-4 flex flex-col h-[calc(100%-110px)]">
              <div className="flex-1 overflow-y-auto space-y-3">
                {messages.map(msg => (
                  <div key={msg.id} className={`flex gap-2 items-end ${msg.sender === 'me' ? 'flex-row-reverse' : ''}`}>
                    {msg.sender === 'other' && <div className="w-7 h-7 rounded-full bg-gray-300 flex-shrink-0"></div>}
                    <div className={`p-2.5 rounded-2xl text-xs whitespace-pre-wrap max-w-[85%] ${msg.sender === 'me' ? 'bg-blue-500 text-white rounded-br-none' : 'bg-gray-200 text-gray-800 rounded-bl-none'}`}>
                      {msg.text}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="absolute bottom-0 w-full p-3 bg-white border-t border-gray-200 pb-12 flex gap-2 items-end">
              <div ref={inputAreaRef} className={`flex-1 min-h-[36px] rounded-2xl flex items-center px-3 cursor-text transition-all duration-200 py-2 ${orbState.isHoveringTarget ? 'bg-blue-100 ring-2 ring-blue-400' : 'bg-gray-100 text-gray-800'}`}>
                {messageInput ? (
                  <div className="text-xs whitespace-pre-wrap leading-relaxed">{messageInput}</div>
                ) : (
                  clipboard && currentScreen === 'message' ? (
                    <span className={`text-xs font-medium ${orbState.isHoveringTarget ? 'text-blue-600' : 'text-blue-500'}`}>{orbState.isHoveringTarget ? 'ここにドロップ！' : '玉をここにドロップ...'}</span>
                  ) : (
                    <span className="text-gray-400 text-xs">メッセージを入力</span>
                  )
                )}
              </div>
              <button className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 transition-colors ${messageInput ? 'bg-blue-500 text-white shadow-md active:scale-95' : 'bg-gray-200 text-gray-400'}`} onClick={handleSendMessage} disabled={!messageInput}>
                <LucideSend size={16} className={messageInput ? 'ml-0.5' : ''} />
              </button>
            </div>
            <AppHomeIndicator />
          </div>
        </div>

        {/* --- Draggable Orb --- */}
        {orbState.visible && (
          <div
            className="absolute z-[200] cursor-grab active:cursor-grabbing flex items-center justify-center"
            style={{
              width: '60px', height: '60px', left: 0, top: 0,
              transform: `translate(${orbState.x - 30}px, ${orbState.y - 30}px)`,
              // 跳ねる(1.56)設定を排除し、滑らかに減速するイージングに変更
              transition: orbState.animate ? `transform ${orbState.duration}ms cubic-bezier(0.2, 0.8, 0.2, 1)` : 'none',
              touchAction: 'none',
            }}
            onPointerDown={handleOrbPointerDown}
          >
            <div
              className="rounded-full"
              style={{
                width: '40px', height: '40px', opacity: orbState.opacity,
                transform: `scale(${orbState.scale})`,
                // こちらも同様に滑らかなイージングへ変更
                transition: orbState.animate ? `transform ${orbState.duration}ms cubic-bezier(0.2, 0.8, 0.2, 1), opacity ${orbState.duration}ms ease-out` : 'none',
                backgroundColor: '#00A3FF',
                boxShadow: orbState.isDragging ? '0 8px 24px rgba(0, 163, 255, 0.4)' : '0 4px 12px rgba(0, 163, 255, 0.2)',
              }}
            />
          </div>
        )}

        {/* Menus */}
        {copyMenu && (
          <div className="absolute z-[210] flex items-center gap-2 bg-zinc-800 text-white px-3 py-1.5 rounded-full shadow-xl border border-zinc-700 animate-in fade-in zoom-in duration-200" style={{ left: copyMenu.x, top: copyMenu.y, transform: 'translate(-50%, -100%)' }}>
            <button className="flex items-center gap-1.5 text-sm font-medium text-white" onClick={handleCopy}><LucideCopy size={16} /> コピー</button>
          </div>
        )}

        {currentScreen !== 'home' && (
          <div 
            className="absolute w-full h-[80px] flex justify-center z-[250] touch-none cursor-ns-resize"
            style={{ bottom: '-40px' }}
            onPointerDown={handleHomePointerDown}
            onPointerMove={handleHomePointerMove}
            onPointerUp={handleHomePointerUp}
            onPointerLeave={handleHomePointerUp}
            onPointerCancel={handleHomePointerUp}
          />
        )}

        {toast && (
          <div className="absolute bottom-16 left-1/2 -translate-x-1/2 bg-black/80 text-white px-3 py-1.5 rounded-full text-xs flex items-center gap-1.5 z-[250] animate-in slide-in-from-bottom-5 fade-in duration-300">
            <LucideCheck size={14} className="text-green-400" />
            {toast}
          </div>
        )}

      </div>
    </div>
  );
}




