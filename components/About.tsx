
import React from 'react';
import { Helmet } from 'react-helmet-async';
import { useAuth } from '../contexts/AuthContext';

const About: React.FC = () => {
  const { systemConfig } = useAuth();

  const regularCredits = systemConfig?.regular_credits ?? 8;
  const inviteCredits = systemConfig?.invite_credits ?? 15;
  const dailyCheckinCredits = systemConfig?.daily_checkin_credits ?? 3;

  const costDefaultSpread = systemConfig?.cost_config?.default_spread ?? 1;
  const costImageGen = systemConfig?.cost_config?.image_generation ?? 3;
  const followupCost = systemConfig?.cost_config?.followup_chat ?? 1;
  const followupFreeCount = 2;

  const contactWechat = systemConfig?.public_content?.contact?.wechat || 'adamworks78';
  const contactEmail = systemConfig?.public_content?.contact?.email || 'adam@7878.store';

  const handleSecretEntry = () => {
      // Secret entry to debug page
      if (window.confirm("进入系统调试模式 (Debug Mode)？")) {
          const url = new URL(window.location.href);
          url.searchParams.set('tab', 'debug');
          window.location.href = url.toString();
      }
  };

  return (
    <div className="bg-white rounded-2xl p-6 md:p-10 shadow-sm border border-stone-200 animate-fade-in space-y-8 min-h-[70vh]">
      <Helmet>
        <title>关于 ADAM TAROT | 平台介绍 | 联系方式</title>
        <meta name="description" content="了解 ADAM TAROT 的设计理念、独特优势以及如何使用本平台进行塔罗学习与占卜。" />
      </Helmet>

      <div>
        <h2 className="font-serif text-2xl md:text-3xl font-bold text-stone-800 mb-4 border-l-4 border-yellow-600 pl-4">关于 ADAM TAROT</h2>
        <p className="text-stone-600 leading-relaxed text-lg">
          ADAM TAROT 是一个融合了古老神秘学智慧与现代人工智能技术的互动式塔罗平台。
          我们的目标不仅仅是提供简单的占卜结果，而是建立一个系统化的学习与探索空间，帮助用户深入理解塔罗牌背后的符号学、元素论与灵数哲学。
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-stone-50 p-6 rounded-xl border border-stone-200">
              <h3 className="font-bold text-purple-900 text-xl mb-3">🏛 系统化知识架构</h3>
              <p className="text-stone-600 text-sm mb-2">
                  我们将零散的知识点整合为统一的<strong>“系统架构”</strong>模块：
              </p>
              <ul className="list-disc list-inside text-stone-600 text-xs space-y-1">
                  <li><strong>宏观概览：</strong> 78张牌的完整结构与大/小阿卡纳分类。</li>
                  <li><strong>四大元素：</strong> 火、水、风、土的深度解析，包括能量诊断与宫廷牌性格。</li>
                  <li><strong>灵数流变：</strong> 从Ace到10的数字哲学，以及愚人之旅的进阶对应关系。</li>
                  <li><strong>单牌百科：</strong> 单牌深度释义查询。</li>
              </ul>
          </div>
          <div className="bg-stone-50 p-6 rounded-xl border border-stone-200">
              <h3 className="font-bold text-purple-900 text-xl mb-3">🤖 最强 AI 深度实战</h3>
              <p className="text-stone-600 text-sm mb-2">
                  集成 <strong>Google Gemini 3.0 Preview</strong> 模型，为您提供超越传统查书式的、具有上下文感知能力的深度解牌。
              </p>
              <ul className="list-disc list-inside text-stone-600 text-xs space-y-1">
                  <li><strong>经典牌阵：</strong> 圣三角、时间之箭、四季牌阵等。</li>
                  <li><strong>特色模拟：</strong> 足球比赛预测、股市金融分析、暗恋关系探索等垂直领域应用。</li>
                  <li><strong>智能追问：</strong> 支持与导师进行多轮对话，解答心中疑惑。</li>
              </ul>
          </div>
          <div className="bg-stone-50 p-6 rounded-xl border border-stone-200">
              <h3 className="font-bold text-purple-900 text-xl mb-3">🎓 个人成长体系</h3>
              <p className="text-stone-600 text-sm">
                  通过<strong>水平测试</strong>评估您的塔罗基础，并为您量身定制阶段性的<strong>学习计划</strong>，追踪学习进度，从入门到精通。
              </p>
          </div>
          <div className="bg-stone-50 p-6 rounded-xl border border-stone-200">
              <h3 className="font-bold text-purple-900 text-xl mb-3">🎨 专属牌灵艺术</h3>
              <p className="text-stone-600 text-sm">
                  利用 AI 绘图技术（Gemini / Pollinations），根据您的选择与签名，生成独一无二的<strong>塔罗牌灵艺术画作</strong>，支持水彩、赛博朋克、哥特等多种风格。
              </p>
          </div>
      </div>

      <div className="bg-yellow-50 border border-yellow-100 p-6 rounded-xl">
          <h3 className="font-bold text-yellow-800 mb-2">💡 积分与收费说明</h3>
          <ul className="list-disc list-inside space-y-2 text-stone-700 text-sm">
              <li><strong>新用户福利：</strong> 注册即送 <strong>{regularCredits}</strong> 积分（使用邀请码注册送 <strong>{inviteCredits}</strong> 积分）。</li>
              <li><strong>每日签到：</strong> 每天登录签到可获得 <strong>{dailyCheckinCredits}</strong> 积分。</li>
              <li><strong>占卜消耗：</strong> 基础牌阵消耗 <strong>{costDefaultSpread}</strong> 积分/次（特殊复杂牌阵可能略高）。</li>
              <li><strong>绘图消耗：</strong> Gemini 引擎消耗 <strong>{costImageGen}</strong> 积分/次（生成失败自动退款），Pollinations 引擎免费。</li>
              <li><strong>学习计划：</strong> 免费生成。</li>
              <li><strong>追问机制：</strong> 每次占卜的前 {followupFreeCount} 次追问免费，后续每次消耗 {followupCost} 积分。</li>
              <li><strong>充值方式：</strong> 充值相关请前往“个人中心 - 充值”。如需兑换码/对公合作，请联系管理员。</li>
          </ul>
      </div>

      <div className="bg-stone-50 p-6 rounded-xl border border-stone-200">
          <h3 className="font-bold text-stone-800 text-xl mb-4">📚 网站使用指南</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-stone-700">
              <div className="bg-white border border-stone-200 rounded-lg p-4">
                  <div className="font-bold text-stone-800 mb-2">1. 注册与登录</div>
                  <div className="text-stone-600 leading-relaxed">
                      完成注册后会获得 <strong>{regularCredits}</strong> 积分；若使用邀请码注册将获得 <strong>{inviteCredits}</strong> 积分。
                  </div>
              </div>
              <div className="bg-white border border-stone-200 rounded-lg p-4">
                  <div className="font-bold text-stone-800 mb-2">2. 每日签到</div>
                  <div className="text-stone-600 leading-relaxed">
                      每天登录后记得签到，可获得 <strong>{dailyCheckinCredits}</strong> 积分奖励。
                  </div>
              </div>
              <div className="bg-white border border-stone-200 rounded-lg p-4">
                  <div className="font-bold text-stone-800 mb-2">3. 选择牌阵并解读</div>
                  <div className="text-stone-600 leading-relaxed">
                      在“占卜模拟”中选择牌阵、抽牌并提交问题即可开始解读。通用牌阵默认消耗 <strong>{costDefaultSpread}</strong> 积分/次。
                  </div>
              </div>
              <div className="bg-white border border-stone-200 rounded-lg p-4">
                  <div className="font-bold text-stone-800 mb-2">4. 追问与多轮对话</div>
                  <div className="text-stone-600 leading-relaxed">
                      每次解读支持追问：前 {followupFreeCount} 次免费，之后每次消耗 <strong>{followupCost}</strong> 积分。
                  </div>
              </div>
              <div className="bg-white border border-stone-200 rounded-lg p-4">
                  <div className="font-bold text-stone-800 mb-2">5. 牌灵艺术（生图）</div>
                  <div className="text-stone-600 leading-relaxed">
                      你可以在“牌灵广场/生成”体验 AI 生图：Gemini 引擎消耗 <strong>{costImageGen}</strong> 积分/次，Pollinations 引擎免费。
                  </div>
              </div>
              <div className="bg-white border border-stone-200 rounded-lg p-4">
                  <div className="font-bold text-stone-800 mb-2">6. 充值与返现</div>
                  <div className="text-stone-600 leading-relaxed">
                      充值入口在“个人中心 - 充值”。若你拥有邀请码并开通 VIP 邀请权限，邀请好友充值后可获得返现现金积分。
                  </div>
              </div>
          </div>
      </div>

      <div>
          <h3 className="font-bold text-stone-800 text-xl mb-4">联系我们</h3>
          <p className="text-stone-600 mb-4">
              如果您在使用过程中遇到任何问题，或有商务合作意向，请通过以下方式联系：
          </p>
          <div className="flex flex-col md:flex-row gap-4">
              <div className="bg-white border border-stone-200 p-4 rounded-lg flex items-center gap-3 shadow-sm">
                  <span className="text-2xl">💬</span>
                  <div>
                      <div className="text-xs text-stone-400 uppercase font-bold">微信 (WeChat)</div>
                      <div className="font-bold text-stone-800 select-all">{contactWechat}</div>
                  </div>
              </div>
              <div className="bg-white border border-stone-200 p-4 rounded-lg flex items-center gap-3 shadow-sm">
                  <span className="text-2xl">📧</span>
                  <div>
                      <div className="text-xs text-stone-400 uppercase font-bold">Email</div>
                      <div className="font-bold text-stone-800 select-all">{contactEmail}</div>
                  </div>
              </div>
          </div>
      </div>
      
      <div className="text-center text-stone-400 text-xs pt-8 border-t border-stone-100">
          <p 
            onClick={handleSecretEntry}
            className="cursor-pointer hover:text-purple-600 transition-colors inline-block"
            title="点击进入调试模式"
          >
            ADAM TAROT © 2025. All Rights Reserved.
          </p>
          <p>Made with ❤️ and ✨ Stardust.</p>
      </div>
    </div>
  );
};

export default About;
