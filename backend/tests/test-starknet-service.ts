import { StarknetService } from '../src/services/starknetService';

// Test data from Voyager API response
const TEST_TRANSACTION_HASH = '0x23a59e7b91294e769535165783631dfd247409782c62d9dffc1ef8685ee8c0f';

// Expected data from Voyager response
const EXPECTED_DATA = {
  // First USDT transfer from the tokensTransferred array
  transfer: {
    from: '0x01f2c05f92812ac75c7f74225ed21898f6c9db77a9e368105080c8fcab7b10cb', // Original Voyager format (what users will provide)
    to: '0x04505a9f06f2bd639b6601f37a4dc0908bb70e8e0e0c34b1220827d64f4fc066',
    amount: 1655.782009,
    tokenAddress: '0x68f5c6a61780768455de69077e07e89787839bf8166decfbf92b645209c0fb8', // StarkNet.js format (what events return)
    symbol: 'USDT'
  },
  // Status data from header
  executionStatus: 'SUCCEEDED', // Voyager: "Succeeded" -> StarkNet.js: "SUCCEEDED"
  finalityStatus: 'ACCEPTED_ON_L2', // Voyager: "Accepted on L2" -> StarkNet.js: "ACCEPTED_ON_L2"
  blockNumber: 1638246
};

async function testStarknetService() {
  console.log('🧪 Testing StarkNet Service with real transaction data...\n');
  
  try {
    // Test 1: Verify transaction with correct parameters (should succeed)
    console.log('✅ Test 1: Verifying transaction with correct parameters');
    console.log(`Transaction Hash: ${TEST_TRANSACTION_HASH}`);
    console.log(`Expected Sender: ${EXPECTED_DATA.transfer.from}`);
    console.log(`Expected Recipient: ${EXPECTED_DATA.transfer.to}`);
    console.log(`Expected Amount: ${EXPECTED_DATA.transfer.amount} USDT\n`);
    
    const verification = await StarknetService.verifyTransaction(
      TEST_TRANSACTION_HASH,
      EXPECTED_DATA.transfer.from,
      EXPECTED_DATA.transfer.to,
      EXPECTED_DATA.transfer.amount
    );
    
    console.log('Verification Result:', JSON.stringify(verification, null, 2));
    
    if (verification.isValid) {
      console.log('✅ Transaction verification PASSED!\n');
      
      // Verify the details match expected data
      console.log('🔍 Comparing with expected Voyager data:');
      console.log(`Sender Match: ${verification.details?.sender === EXPECTED_DATA.transfer.from ? '✅' : '❌'}`);
      console.log(`Recipient Match: ${verification.details?.recipient === EXPECTED_DATA.transfer.to ? '✅' : '❌'}`);
      console.log(`Token Contract Match: ${verification.details?.tokenContract === EXPECTED_DATA.transfer.tokenAddress ? '✅' : '❌'}`);
      console.log(`Status Match: ${verification.details?.status === EXPECTED_DATA.executionStatus ? '✅' : '❌'}`);
      
      // Check amount (convert from wei to decimal for comparison)
      const actualAmount = parseFloat(verification.details?.amount || '0') / 1000000; // Convert from wei
      const amountMatch = Math.abs(actualAmount - EXPECTED_DATA.transfer.amount) < 0.000001;
      console.log(`Amount Match: ${amountMatch ? '✅' : '❌'} (Expected: ${EXPECTED_DATA.transfer.amount}, Got: ${actualAmount})`);
      
    } else {
      console.log('❌ Transaction verification FAILED!');
      console.log(`Error: ${verification.error}\n`);
    }
    
    // Test 2: Test transaction status method
    console.log('\n🔍 Test 2: Testing getTransactionStatus method');
    const status = await StarknetService.getTransactionStatus(TEST_TRANSACTION_HASH);
    console.log(`Transaction Status: ${status}`);
    console.log(`Status Match: ${status === EXPECTED_DATA.executionStatus ? '✅' : '❌'}\n`);
    
    // Test 3: Test confirmation checking
    console.log('📊 Test 3: Testing confirmation checking');
    const hasConfirmations = await StarknetService.hasEnoughConfirmations(TEST_TRANSACTION_HASH, 1);
    console.log(`Has Confirmations: ${hasConfirmations ? '✅' : '❌'} (Should be true for old transaction)\n`);
    
    // Test 4: Test with wrong parameters (should fail)
    console.log('❌ Test 4: Testing with wrong sender (should fail)');
    const wrongSenderVerification = await StarknetService.verifyTransaction(
      TEST_TRANSACTION_HASH,
      '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef', // Wrong sender
      EXPECTED_DATA.transfer.to,
      EXPECTED_DATA.transfer.amount
    );
    
    console.log(`Wrong Sender Result: ${wrongSenderVerification.isValid ? '❌ Should have failed!' : '✅ Correctly failed'}`);
    console.log(`Error Message: ${wrongSenderVerification.error}\n`);
    
    // Test 5: Test with wrong amount (should fail)
    console.log('❌ Test 5: Testing with wrong amount (should fail)');
    const wrongAmountVerification = await StarknetService.verifyTransaction(
      TEST_TRANSACTION_HASH,
      EXPECTED_DATA.transfer.from,
      EXPECTED_DATA.transfer.to,
      999.999 // Wrong amount
    );
    
    console.log(`Wrong Amount Result: ${wrongAmountVerification.isValid ? '❌ Should have failed!' : '✅ Correctly failed'}`);
    console.log(`Error Message: ${wrongAmountVerification.error}\n`);
    
    // Test 6: Test with non-existent transaction (should fail)
    console.log('❌ Test 6: Testing with non-existent transaction (should fail)');
    const nonExistentVerification = await StarknetService.verifyTransaction(
      '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef', // Non-existent hash
      EXPECTED_DATA.transfer.from,
      EXPECTED_DATA.transfer.to,
      EXPECTED_DATA.transfer.amount
    );
    
    console.log(`Non-existent Transaction Result: ${nonExistentVerification.isValid ? '❌ Should have failed!' : '✅ Correctly failed'}`);
    console.log(`Error Message: ${nonExistentVerification.error}\n`);
    
    console.log('🎉 All tests completed!');
    
  } catch (error) {
    console.error('❌ Test failed with error:', error);
  }
}

// Additional function to compare raw StarkNet.js data with Voyager data
async function compareRawData() {
  console.log('\n📋 Raw Data Comparison with Voyager API Response\n');
  
  try {
    // Get raw transaction receipt from starknet.js
    const provider = new (await import('starknet')).RpcProvider({
      nodeUrl: process.env.STARKNET_RPC_URL || 'https://starknet-mainnet.public.blastapi.io'
    });
    
    const receipt = await provider.getTransactionReceipt(TEST_TRANSACTION_HASH);
    
    console.log('Raw StarkNet.js Receipt Structure:');
    console.log('- execution_status:', (receipt as any).execution_status);
    console.log('- finality_status:', (receipt as any).finality_status);
    console.log('- block_number:', (receipt as any).block_number);
    console.log('- events count:', (receipt as any).events?.length || 0);
    
    // Find USDT Transfer events
    const events = (receipt as any).events || [];
    const usdtTransferEvents = events.filter((event: any) => 
      event.from_address?.toLowerCase() === EXPECTED_DATA.transfer.tokenAddress.toLowerCase() &&
      event.keys?.[0] === '0x99cd8bde557814842a3121e8ddfd433a539b8c9f14bf31ebf108d12e6196e9'
    );
    
    console.log('- USDT Transfer events found:', usdtTransferEvents.length);
    
    if (usdtTransferEvents.length > 0) {
      console.log('\nFirst USDT Transfer Event:');
      console.log('- from_address:', usdtTransferEvents[0].from_address);
      console.log('- keys:', usdtTransferEvents[0].keys);
      console.log('- data length:', usdtTransferEvents[0].data?.length);
      console.log('- data:', usdtTransferEvents[0].data);
    }
    
    console.log('\nComparison with Voyager:');
    console.log(`Execution Status: StarkNet.js="${(receipt as any).execution_status}" vs Voyager="Succeeded"`);
    console.log(`Finality Status: StarkNet.js="${(receipt as any).finality_status}" vs Voyager="Accepted on L2"`);
    console.log(`Block Number: StarkNet.js="${(receipt as any).block_number}" vs Voyager="${EXPECTED_DATA.blockNumber}"`);
    
  } catch (error) {
    console.error('❌ Raw data comparison failed:', error);
  }
}

// Run the tests
async function runAllTests() {
  await testStarknetService();
  await compareRawData();
}

// Execute if running directly
if (require.main === module) {
  runAllTests().catch(console.error);
}

export { testStarknetService, compareRawData, runAllTests }; 