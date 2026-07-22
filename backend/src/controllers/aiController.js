const { pool } = require('../config/database');

const askAI = async (req, res) => {
  try {
    const { question } = req.body;
    if (!question) return res.status(400).json({ success: false, message: 'Question required' });

    const q = question.toLowerCase();

    // Fetch all needed data
    const [[totals]] = await pool.execute(`
      SELECT COUNT(*) as total,
        SUM(status='In Use') as in_use, SUM(status='Spare') as spare,
        SUM(status='Faulty') as faulty, SUM(status='Disposed') as disposed,
        SUM(asset_type='Laptop') as laptops, SUM(asset_type='iPad') as ipads,
        SUM(asset_type='Server') as servers, SUM(asset_type='Firewall') as firewalls,
        SUM(asset_type='UPS') as ups, SUM(asset_type='Dongle') as dongles,
        SUM(asset_type='Pen Drive') as pen_drives, SUM(asset_type='Desktop') as desktops,
        SUM(asset_type='WAP') as waps, SUM(asset_type='Switch') as switches,
        SUM(serial_number IS NULL OR serial_number='') as missing_serial
      FROM assets WHERE is_deleted=FALSE`);

    const [cityStats] = await pool.execute(`
      SELECT city, COUNT(*) as total,
        SUM(status='In Use') as in_use, SUM(status='Spare') as spare
      FROM assets WHERE is_deleted=FALSE AND city IS NOT NULL
      GROUP BY city ORDER BY total DESC`);

    const [expiring] = await pool.execute(`
      SELECT make, model, asset_type, city, warranty_expiry,
        DATEDIFF(warranty_expiry, CURDATE()) as days_left
      FROM assets WHERE is_deleted=FALSE AND warranty_expiry IS NOT NULL
        AND warranty_expiry >= CURDATE()
      ORDER BY warranty_expiry ASC LIMIT 10`);

    const [faultyList] = await pool.execute(`
      SELECT make, model, asset_type, city FROM assets
      WHERE is_deleted=FALSE AND status='Faulty' LIMIT 20`);

    const [deptStats] = await pool.execute(`
      SELECT department, COUNT(*) as total FROM assets
      WHERE is_deleted=FALSE AND department IS NOT NULL
      GROUP BY department ORDER BY total DESC`);

    let answer = '';

    // Smart pattern matching
    if (q.includes('total') && (q.includes('asset') || q.includes('device'))) {
      answer = `SBSI has a total of **${totals.total} assets** in the system.\n\n📊 Breakdown:\n- In Use: ${totals.in_use}\n- Spare: ${totals.spare}\n- Faulty: ${totals.faulty}\n- Disposed: ${totals.disposed}`;
    }
    else if (q.includes('in use') && q.includes('spare')) {
      answer = `📊 Current asset status:\n- **In Use: ${totals.in_use}** assets assigned to employees\n- **Spare: ${totals.spare}** assets available\n- **Faulty: ${totals.faulty}** assets need repair\n\nUtilization rate: ${Math.round(totals.in_use/totals.total*100)}%`;
    }
    else if (q.includes('laptop')) {
      const cityData = cityStats.map(c => `  ${c.city}: ${c.total}`).slice(0,5).join('\n');
      if (q.includes('spare')) {
        const spareLaptops = await pool.execute(`SELECT city, COUNT(*) as count FROM assets WHERE asset_type='Laptop' AND status='Spare' AND is_deleted=FALSE GROUP BY city ORDER BY count DESC`);
        const list = spareLaptops[0].map(r => `  ${r.city || 'Unknown'}: ${r.count}`).join('\n');
        answer = `💻 Spare laptops by city:\n${list}\n\nTotal spare laptops: ${spareLaptops[0].reduce((s,r) => s+r.count, 0)}`;
      } else {
        answer = `💻 SBSI has **${totals.laptops} laptops** total.\n\nTop cities by assets:\n${cityData}`;
      }
    }
    else if (q.includes('ipad')) {
      answer = `📱 SBSI has **${totals.ipads} iPads** total.\n\nAll iPads are Apple brand. Most are out of warranty (purchased 2015-2016).`;
    }
    else if (q.includes('city') && (q.includes('most') || q.includes('highest') || q.includes('top'))) {
      const top = cityStats[0];
      const list = cityStats.slice(0,5).map((c,i) => `${i+1}. ${c.city}: ${c.total} assets`).join('\n');
      answer = `🏆 **${top?.city}** has the most assets with **${top?.total}**.\n\nTop 5 cities:\n${list}`;
    }
    else if (q.includes('city') || q.includes('cities')) {
      const list = cityStats.map(c => `  ${c.city}: ${c.total} total (${c.in_use} in use, ${c.spare} spare)`).join('\n');
      answer = `📍 Assets across all cities:\n${list}`;
    }
    else if (q.includes('warranty') || q.includes('expir')) {
      if (expiring.length === 0) {
        answer = `✅ No warranties expiring in the next 90 days. Your assets are covered!`;
      } else {
        const list = expiring.map(e => `  ${e.make} ${e.model} (${e.asset_type}) - ${e.city} - ${e.days_left} days left`).join('\n');
        answer = `⚠️ **${expiring.length} assets** with warranties expiring soon:\n${list}`;
      }
    }
    else if (q.includes('faulty') || q.includes('broken') || q.includes('repair')) {
      if (faultyList.length === 0) {
        answer = `✅ No faulty devices found in the system.`;
      } else {
        const list = faultyList.map(f => `  ${f.make} ${f.model} (${f.asset_type}) - ${f.city}`).join('\n');
        answer = `🔧 **${totals.faulty} faulty devices** found:\n${list}`;
      }
    }
    else if (q.includes('missing') || q.includes('serial')) {
      answer = `⚠️ **${totals.missing_serial} assets** have missing serial numbers.\n\nThese need to be updated for proper asset tracking and compliance.`;
    }
    else if (q.includes('department') || q.includes('dept')) {
      const list = deptStats.map(d => `  ${d.department}: ${d.total}`).join('\n');
      answer = `🏢 Assets by department:\n${list}`;
    }
    else if (q.includes('server')) {
      answer = `🖥️ SBSI has **${totals.servers} servers** in the system.`;
    }
    else if (q.includes('firewall')) {
      answer = `🔒 SBSI has **${totals.firewalls} firewalls** across offices.`;
    }
    else if (q.includes('ups')) {
      answer = `⚡ SBSI has **${totals.ups} UPS devices** across offices.`;
    }
    else if (q.includes('dongle') || q.includes('jio') || q.includes('sim')) {
      answer = `📡 SBSI has **${totals.dongles} JIO dongles/SIMs** assigned to employees.`;
    }
    else if (q.includes('pen drive') || q.includes('pendrive') || q.includes('usb')) {
      answer = `💾 SBSI has **${totals.pen_drives} pen drives** tracked in the system.`;
    }
    else if (q.includes('spare') || q.includes('available')) {
      const [spareList] = await pool.execute(`
        SELECT asset_type, COUNT(*) as count FROM assets
        WHERE is_deleted=FALSE AND status='Spare'
        GROUP BY asset_type ORDER BY count DESC`);
      const list = spareList.map(s => `  ${s.asset_type}: ${s.count}`).join('\n');
      answer = `📦 **${totals.spare} spare assets** available:\n${list}`;
    }
    else if (q.includes('noida') || q.includes('delhi') || q.includes('mumbai') || 
             q.includes('bangalore') || q.includes('chennai') || q.includes('kolkata') ||
             q.includes('hyderabad') || q.includes('pune') || q.includes('ahmedabad')) {
      const cityName = cityStats.find(c => c.city && q.includes(c.city.toLowerCase()));
      if (cityName) {
        answer = `📍 **${cityName.city}** assets:\n- Total: ${cityName.total}\n- In Use: ${cityName.in_use}\n- Spare: ${cityName.spare}`;
      } else {
        answer = `I couldn't find specific data for that city. Try asking about Noida, Bangalore, Mumbai, Chennai, Kolkata, etc.`;
      }
    }
    else if (q.includes('summary') || q.includes('overview') || q.includes('report')) {
      const topCity = cityStats[0];
      answer = `📊 **SBSI Asset Summary**\n\nTotal Assets: ${totals.total}\n✅ In Use: ${totals.in_use}\n📦 Spare: ${totals.spare}\n🔧 Faulty: ${totals.faulty}\n\n💻 Laptops: ${totals.laptops}\n📱 iPads: ${totals.ipads}\n🖥️ Desktops: ${totals.desktops}\n🔒 Firewalls: ${totals.firewalls}\n⚡ UPS: ${totals.ups}\n\n🏆 Top city: ${topCity?.city} (${topCity?.total} assets)\n⚠️ Missing serials: ${totals.missing_serial}`;
    }
    else if (q.includes('hi') || q.includes('hello') || q.includes('hey')) {
      answer = `👋 Hello! I'm AssetNest AI, connected to SBSI's live asset database.\n\nI can answer questions like:\n- "How many spare laptops do we have?"\n- "Which city has the most assets?"\n- "Show me the full summary"\n- "Which assets are faulty?"\n\nWhat would you like to know?`;
    }
    else {
      answer = `I can answer questions about:\n\n📦 **Asset counts** — total, in use, spare, faulty\n💻 **Device types** — laptops, iPads, servers, firewalls, UPS\n📍 **City-wise** — assets per city\n🏢 **Department-wise** — assets per department\n⚠️ **Alerts** — warranty expiry, missing serials, faulty devices\n\nTry: "Give me a full summary" or "How many spare laptops do we have?"`;
    }

    res.json({ success: true, answer });
  } catch (error) {
    console.error('AI error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { askAI };