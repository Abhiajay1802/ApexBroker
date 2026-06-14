import { registerUser, authenticateUser, getUserById, updateSubscriptions, updateHoldings, simulateTrade, addPriceAlert, removePriceAlert } from '../services/userService.js';
import { getAllStocks, seedStocks } from '../services/stockService.js';
import { connectDB, checkMockMode } from '../config/db.js';
import { INITIAL_VIRTUAL_CASH, formatINR } from '../config/currency.js';
import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

const runTests = async () => {
  console.log('--------------------------------------------------');
  console.log('[Test Suite] Launching System Verification Tests...');
  console.log('--------------------------------------------------');

  // 1. Database Connection & Setup
  await connectDB();
  await seedStocks();
  const isMock = checkMockMode();
  console.log(`[Test Suite] Running in ${isMock ? 'MOCK' : 'MONGODB'} database mode.`);

  const testEmail = `test_${Math.random().toString(36).substr(2, 9)}@broker.com`;
  const testPassword = 'securepassword123';
  let userId = null;

  try {
    // 2. Test User Registration
    console.log(`\n[Test 1] Registering test user: ${testEmail}...`);
    const registeredUser = await registerUser(testEmail, testPassword);
    userId = registeredUser._id;
    console.log(`[PASS] User registered successfully with ID: ${userId}`);

    // Registering duplicate user should fail
    try {
      await registerUser(testEmail, testPassword);
      console.error('[FAIL] Registered duplicate email, but it should have failed!');
      process.exit(1);
    } catch (err) {
      console.log(`[PASS] Duplicate registration blocked as expected: ${err.message}`);
    }

    // 3. Test Authentication
    console.log(`\n[Test 2] Authenticating credentials...`);
    const loggedInUser = await authenticateUser(testEmail, testPassword);
    console.log(`[PASS] Login successful for user: ${loggedInUser.email}`);

    // Invalid password login should fail
    try {
      await authenticateUser(testEmail, 'wrongpassword');
      console.error('[FAIL] Authenticated user with invalid password, should have failed!');
      process.exit(1);
    } catch (err) {
      console.log(`[PASS] Bad password attempt blocked as expected: ${err.message}`);
    }

    // 4. Test Stock Retrievability
    console.log(`\n[Test 3] Querying supported stock listings...`);
    const stocks = await getAllStocks();
    const symbols = stocks.map(s => s.symbol);
    console.log('[Test Suite] Found available stocks:', symbols);
    if (symbols.includes('GOOG') && symbols.includes('TSLA') && symbols.includes('AMZN') && symbols.includes('META') && symbols.includes('NVDA')) {
      console.log('[PASS] Exactly all 5 supported stock tickers exist.');
    } else {
      console.error('[FAIL] Supported stock list mismatch!', symbols);
      process.exit(1);
    }

    // 5. Test Subscriptions Updates
    console.log(`\n[Test 4] Updating subscriptions for user ${userId}...`);
    const newSubs = ['TSLA', 'NVDA', 'GOOG'];
    const updatedUserSubs = await updateSubscriptions(userId, newSubs);
    console.log('[Test Suite] Updated user subscriptions:', updatedUserSubs.subscriptions);
    if (
      updatedUserSubs.subscriptions.length === 3 &&
      updatedUserSubs.subscriptions.includes('TSLA') &&
      updatedUserSubs.subscriptions.includes('NVDA') &&
      updatedUserSubs.subscriptions.includes('GOOG')
    ) {
      console.log('[PASS] Subscriptions correctly updated and isolated.');
    } else {
      console.error('[FAIL] Subscription update mismatch!');
      process.exit(1);
    }

    // 6. Test Holdings Modification
    console.log(`\n[Test 5] Updating stock holdings shares counts...`);
    const updatedUserHoldings = await updateHoldings(userId, 'TSLA', 25);
    // Support Mongoose Map structure as well as plain object in mock
    const tslaHoldings = updatedUserHoldings.holdings instanceof Map 
      ? updatedUserHoldings.holdings.get('TSLA') 
      : updatedUserHoldings.holdings['TSLA'];
      
    console.log(`[Test Suite] Current TSLA shares owned: ${tslaHoldings}`);
    if (tslaHoldings === 25) {
      console.log('[PASS] Holdings correctly saved and aggregated.');
    } else {
      console.error('[FAIL] Holdings count mismatch!');
      process.exit(1);
    }

    // 7. Test Simulated Trade (BUY)
    console.log(`\n[Test 6] Executing simulated BUY trade for TSLA...`);
    const userAfterBuy = await simulateTrade(userId, 'TSLA', 'BUY', 5);
    const buyHoldings = userAfterBuy.holdings instanceof Map
      ? userAfterBuy.holdings.get('TSLA')
      : userAfterBuy.holdings['TSLA'];
    if (buyHoldings === 30 && userAfterBuy.cash < INITIAL_VIRTUAL_CASH) {
      console.log(`[PASS] BUY trade executed. TSLA shares: ${buyHoldings}, Cash: ${formatINR(userAfterBuy.cash)}`);
    } else {
      console.error('[FAIL] BUY trade mismatch!', { buyHoldings, cash: userAfterBuy.cash });
      process.exit(1);
    }

    // Invalid SELL (insufficient shares) should fail
    try {
      await simulateTrade(userId, 'TSLA', 'SELL', 9999);
      console.error('[FAIL] SELL with insufficient shares should have failed!');
      process.exit(1);
    } catch (err) {
      console.log(`[PASS] Insufficient shares SELL blocked: ${err.message}`);
    }

    // 8. Test Price Alerts
    console.log(`\n[Test 7] Creating price alert for NVDA...`);
    const nvdaStock = stocks.find(s => s.symbol === 'NVDA');
    const alertTarget = parseFloat((nvdaStock.price * 0.95).toFixed(2));
    const userWithAlert = await addPriceAlert(userId, 'NVDA', alertTarget, '<=');
    const activeAlert = userWithAlert.alerts.find(a => a.symbol === 'NVDA' && a.isActive);
    if (activeAlert && activeAlert.targetPrice === alertTarget) {
      console.log(`[PASS] Price alert created for NVDA at ${formatINR(alertTarget)}`);
    } else {
      console.error('[FAIL] Price alert creation mismatch!');
      process.exit(1);
    }

    console.log(`\n[Test 8] Removing price alert...`);
    const userAfterDelete = await removePriceAlert(userId, activeAlert._id);
    const alertStillActive = userAfterDelete.alerts.some(a => a._id.toString() === activeAlert._id.toString());
    if (!alertStillActive) {
      console.log('[PASS] Price alert removed successfully.');
    } else {
      console.error('[FAIL] Price alert was not removed!');
      process.exit(1);
    }

    console.log('\n--------------------------------------------------');
    console.log('[SUCCESS] All backend integration tests passed!');
    console.log('--------------------------------------------------');

  } catch (error) {
    console.error('[ERROR] Test failure encountered:', error);
    process.exit(1);
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
      console.log('[Database] Disconnected test connection.');
    }
    process.exit(0);
  }
};

runTests();
